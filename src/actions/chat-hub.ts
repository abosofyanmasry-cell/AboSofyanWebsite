'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Message } from '@/models/Message';
import { GroupMessage } from '@/models/GroupMessage';
import { DirectMessage, peerConversationId } from '@/models/DirectMessage';
import { ChatReadState } from '@/models/ChatReadState';
import { ChatBlock } from '@/models/ChatBlock';
import { User } from '@/models/User';
import { Enrollment } from '@/models/Enrollment';
import { Course } from '@/models/Course';
import { ChatReport } from '@/models/ChatReport';
import { isGroupMember } from '@/lib/group-access';
import { isCurrentUserChatTrainer, getActiveChatTrainerEmail, getActiveChatTrainerName } from '@/actions/managers';
import { getMyGroupCourses } from '@/actions/group-chat';
import type { BaseMessageDTO, ChatKind, ChatReactionDTO, ChatUserDTO, InboxItemDTO } from '@/types/chat';
import { ONLINE_WINDOW_MS } from '@/types/chat';
import { hiddenIdSet } from '@/lib/chat-hidden';
import { consumeImageQuota, getImageQuotaFor } from '@/lib/chat-limits';
import { ChatHiddenMessage } from '@/models/ChatHiddenMessage';
import { sendChatMessage, getAdminConversations } from '@/actions/chat';
import { sendGroupMessage } from '@/actions/group-chat';
import type { ForwardTargetDTO, ChatReportReason } from '@/types/chat';
import { applyReactionToggle, buildReplyRef, isAllowedEmoji, isValidAttachment, mapReactions, toBaseDTO } from '@/lib/chat-mapper';

// ============================================================
// Chat Hub actions — صندوق الدردشات الموحّد (مدرب + جروبات + طلاب)
// + ميزات مشتركة على الرسائل (ريأكشن، تعديل، تثبيت)
// ============================================================

type ActionResult = { success: boolean; error?: string };

const SEND_RATE_WINDOW_MS = 10_000;
const SEND_RATE_MAX = 10;
const GROUP_UNREAD_FALLBACK_MS = 7 * 24 * 60 * 60 * 1000;

function previewOf(m: { text?: string; attachmentType?: string; deleted?: boolean } | null | undefined): string {
  if (!m) return '';
  if (m.deleted) return 'تم حذف الرسالة';
  if (m.attachmentType === 'image') return m.text ? `📷 ${m.text}`.slice(0, 80) : '📷 صورة';
  if (m.attachmentType === 'audio') return '🎤 رسالة صوتية';
  if (m.attachmentType === 'file') return m.text ? `📄 ${m.text}`.slice(0, 80) : '📄 ملف PDF';
  return (m.text || '').slice(0, 80);
}

function isOnline(lastSeenAt?: Date | string | null): boolean {
  if (!lastSeenAt) return false;
  return Date.now() - new Date(lastSeenAt).getTime() < ONLINE_WINDOW_MS;
}

function idOf(doc: { _id: unknown }): string {
  return (doc._id as { toString(): string }).toString();
}

async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name || 'طالب',
    avatar: session.user.avatar || undefined,
  };
}

async function isBlockedEitherWay(a: string, b: string): Promise<{ byMe: boolean; me: boolean }> {
  const rows = await ChatBlock.find({
    $or: [
      { blockerId: a, blockedId: b },
      { blockerId: b, blockedId: a },
    ],
  }).lean<{ blockerId: string; blockedId: string }[]>();
  return {
    byMe: rows.some((r) => r.blockerId === a),
    me: rows.some((r) => r.blockerId === b),
  };
}

// ------------------------------------------------------------
// أعداد غير المقروء للجروبات
// ------------------------------------------------------------
async function groupUnreadMap(userId: string, courseIds: string[], isTrainer: boolean): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  if (courseIds.length === 0) return result;

  const [states, enrollments] = await Promise.all([
    ChatReadState.find({ userId, key: { $in: courseIds.map((c) => `group:${c}`) } }).lean<
      { key: string; lastReadAt: Date }[]
    >(),
    isTrainer
      ? Promise.resolve([] as { courseId: string; grantedAt?: Date; createdAt?: Date }[])
      : Enrollment.find({ userId, courseId: { $in: courseIds } }).lean<
          { courseId: string; grantedAt?: Date; createdAt?: Date }[]
        >(),
  ]);
  const stateMap = new Map(states.map((s) => [s.key, new Date(s.lastReadAt)]));
  const enrollMap = new Map(enrollments.map((e) => [e.courseId, new Date(e.grantedAt || e.createdAt || 0)]));

  await Promise.all(
    courseIds.map(async (courseId) => {
      const fallback = isTrainer ? new Date(Date.now() - GROUP_UNREAD_FALLBACK_MS) : enrollMap.get(courseId) || new Date(Date.now() - GROUP_UNREAD_FALLBACK_MS);
      const since = stateMap.get(`group:${courseId}`) || fallback;
      const n = await GroupMessage.countDocuments({
        courseId,
        createdAt: { $gt: since },
        senderId: { $ne: userId },
        deleted: { $ne: true },
      });
      result.set(courseId, n);
    })
  );
  return result;
}

// ------------------------------------------------------------
// صندوق الدردشات
// ------------------------------------------------------------
export async function getChatInbox(): Promise<{ isTrainer: boolean; items: InboxItemDTO[] }> {
  const me = await currentUser();
  if (!me) return { isTrainer: false, items: [] };

  try {
    await connectToDatabase();
    const isTrainer = await isCurrentUserChatTrainer();
    const items: InboxItemDTO[] = [];

    // 1) محادثة المدرب (للطالب فقط)
    const trainerPromise = (async () => {
      if (isTrainer) return null;
      const [trainerName, trainerEmail, last, unread] = await Promise.all([
        getActiveChatTrainerName(),
        getActiveChatTrainerEmail(),
        Message.findOne({ studentId: me.id }).sort({ createdAt: -1 }).lean<{
          text?: string;
          attachmentType?: string;
          deleted?: boolean;
          createdAt: Date;
          senderId: string;
        } | null>(),
        Message.countDocuments({ studentId: me.id, senderRole: 'admin', readByStudent: false }),
      ]);
      const trainerUser = trainerEmail
        ? await User.findOne({ email: trainerEmail }).select('avatar lastSeenAt').lean<{
            avatar?: string;
            lastSeenAt?: Date;
          } | null>()
        : null;
      const item: InboxItemDTO = {
        key: 'trainer',
        kind: 'trainer',
        title: trainerName,
        avatar: trainerUser?.avatar,
        preview: previewOf(last) || 'تواصل مباشرة مع المدرب',
        lastAt: last ? new Date(last.createdAt).toISOString() : undefined,
        unread,
        online: isOnline(trainerUser?.lastSeenAt),
        lastFromMe: last ? last.senderId === me.id : undefined,
      };
      return item;
    })();

    // 2) جروبات الدورات
    const groupsPromise = (async () => {
      const courses = await getMyGroupCourses();
      if (courses.length === 0) return [] as InboxItemDTO[];
      const ids = courses.map((c) => c.courseId);
      const [lastDocs, unreadMap] = await Promise.all([
        GroupMessage.aggregate([
          { $match: { courseId: { $in: ids } } },
          { $sort: { createdAt: -1 } },
          { $group: { _id: '$courseId', last: { $first: '$$ROOT' } } },
        ]),
        groupUnreadMap(me.id, ids, isTrainer),
      ]);
      const lastMap = new Map<string, Record<string, unknown>>(lastDocs.map((d) => [d._id as string, d.last]));
      return courses.map((c) => {
        const last = lastMap.get(c.courseId) as
          | { text?: string; attachmentType?: string; deleted?: boolean; createdAt: Date; senderId: string; senderName: string }
          | undefined;
        const body = previewOf(last);
        return {
          key: `group:${c.courseId}`,
          kind: 'group' as const,
          title: c.courseTitle,
          avatar: c.thumbnail,
          preview: last ? `${last.senderId === me.id ? 'أنت' : last.senderName}: ${body}` : 'ابدأ المحادثة مع زملائك',
          lastAt: last ? new Date(last.createdAt).toISOString() : undefined,
          unread: unreadMap.get(c.courseId) || 0,
          memberCount: c.memberCount,
          lastFromMe: last ? last.senderId === me.id : undefined,
        };
      });
    })();

    // 3) محادثات الطلاب الخاصة
    const peersPromise = (async () => {
      const convs = await DirectMessage.aggregate([
        { $match: { $or: [{ senderId: me.id }, { recipientId: me.id }] } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: '$conversationId',
            last: { $first: '$$ROOT' },
            unread: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$recipientId', me.id] },
                      { $eq: [{ $ifNull: ['$readAt', null] }, null] },
                      { $ne: ['$deleted', true] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
        { $sort: { 'last.createdAt': -1 } },
        { $limit: 100 },
      ]);
      if (convs.length === 0) return [] as InboxItemDTO[];

      const peerIds = convs.map((c) => (c.last.senderId === me.id ? c.last.recipientId : c.last.senderId) as string);
      const users = await User.find({ _id: { $in: peerIds } })
        .select('name avatar lastSeenAt')
        .lean<{ _id: unknown; name: string; avatar?: string; lastSeenAt?: Date }[]>();
      const userMap = new Map(users.map((u) => [idOf(u), u]));

      const out: InboxItemDTO[] = [];
      for (let i = 0; i < convs.length; i++) {
        const c = convs[i];
        const u = userMap.get(peerIds[i]);
        if (!u) continue;
        out.push({
          key: `peer:${peerIds[i]}`,
          kind: 'peer',
          title: u.name,
          avatar: u.avatar,
          preview: previewOf(c.last),
          lastAt: new Date(c.last.createdAt).toISOString(),
          unread: c.unread as number,
          online: isOnline(u.lastSeenAt),
          lastFromMe: c.last.senderId === me.id,
        });
      }
      return out;
    })();

    const [trainerItem, groupItems, peerItems] = await Promise.all([trainerPromise, groupsPromise, peersPromise]);
    if (trainerItem) items.push(trainerItem);

    const rest = [...groupItems, ...peerItems].sort(
      (a, b) => new Date(b.lastAt || 0).getTime() - new Date(a.lastAt || 0).getTime()
    );
    items.push(...rest);

    return { isTrainer, items };
  } catch (err) {
    console.error('[getChatInbox] Error:', err);
    return { isTrainer: false, items: [] };
  }
}

/** شارة أيقونة الدردشة في الهيدر: إجمالي غير المقروء + هل المستخدم هو مدرب الدردشة */
export async function getChatBadge(): Promise<{ total: number; isTrainer: boolean }> {
  const me = await currentUser();
  if (!me) return { total: 0, isTrainer: false };

  try {
    await connectToDatabase();
    const isTrainer = await isCurrentUserChatTrainer();

    const [direct, peers, courses] = await Promise.all([
      isTrainer
        ? Message.countDocuments({ senderRole: 'student', readByAdmin: false, deleted: { $ne: true } })
        : Message.countDocuments({ studentId: me.id, senderRole: 'admin', readByStudent: false }),
      DirectMessage.countDocuments({ recipientId: me.id, readAt: { $exists: false }, deleted: { $ne: true } }),
      getMyGroupCourses(),
    ]);
    const unreadMap = await groupUnreadMap(
      me.id,
      courses.map((c) => c.courseId),
      isTrainer
    );
    let groups = 0;
    unreadMap.forEach((n) => (groups += n));
    return { total: direct + peers + groups, isTrainer };
  } catch (err) {
    console.error('[getChatBadge] Error:', err);
    return { total: 0, isTrainer: false };
  }
}

// ------------------------------------------------------------
// البحث عن طلاب لبدء محادثة
// ------------------------------------------------------------
async function excludedStaffEmails(): Promise<string[]> {
  const trainer = await getActiveChatTrainerEmail();
  const owner = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  return [trainer, owner].filter((e): e is string => !!e);
}

/** بحث بالاسم عن طلاب آخرين (لا يظهر الإيميل ولا يظهر المدراء/المشرفون) */
export async function searchChatUsers(query: string): Promise<ChatUserDTO[]> {
  const me = await currentUser();
  if (!me) return [];
  const q = query.trim().slice(0, 40);
  if (q.length < 2) return [];

  try {
    await connectToDatabase();
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const staff = await excludedStaffEmails();
    const users = await User.find({
      name: { $regex: escaped, $options: 'i' },
      _id: { $ne: me.id },
      role: { $nin: ['manager', 'supervisor'] },
      email: { $nin: staff },
    })
      .select('name avatar lastSeenAt')
      .limit(20)
      .lean<{ _id: unknown; name: string; avatar?: string; lastSeenAt?: Date }[]>();

    return users.map((u) => ({
      id: idOf(u),
      name: u.name,
      avatar: u.avatar,
      online: isOnline(u.lastSeenAt),
    }));
  } catch (err) {
    console.error('[searchChatUsers] Error:', err);
    return [];
  }
}

/** زملاء الدورات: طلاب مشتركون معك في نفس الدورات — اقتراحات لبدء محادثة */
export async function getClassmates(): Promise<ChatUserDTO[]> {
  const me = await currentUser();
  if (!me) return [];

  try {
    await connectToDatabase();
    const mine = await Enrollment.find({ userId: me.id }).select('courseId').lean<{ courseId: string }[]>();
    if (mine.length === 0) return [];
    const mates = await Enrollment.find({
      courseId: { $in: mine.map((e) => e.courseId) },
      userId: { $ne: me.id },
    })
      .select('userId')
      .limit(200)
      .lean<{ userId: string }[]>();
    const ids = Array.from(new Set(mates.map((m) => m.userId)));
    if (ids.length === 0) return [];

    const staff = await excludedStaffEmails();
    const users = await User.find({
      _id: { $in: ids },
      role: { $nin: ['manager', 'supervisor'] },
      email: { $nin: staff },
    })
      .select('name avatar lastSeenAt')
      .limit(30)
      .lean<{ _id: unknown; name: string; avatar?: string; lastSeenAt?: Date }[]>();

    return users
      .map((u) => ({ id: idOf(u), name: u.name, avatar: u.avatar, online: isOnline(u.lastSeenAt) }))
      .sort((a, b) => Number(b.online) - Number(a.online));
  } catch (err) {
    console.error('[getClassmates] Error:', err);
    return [];
  }
}

// ------------------------------------------------------------
// محادثة طالب ↔ طالب
// ------------------------------------------------------------
export async function getPeerProfile(
  peerId: string
): Promise<{ user: ChatUserDTO; blockedByMe: boolean; blockedMe: boolean } | null> {
  const me = await currentUser();
  if (!me || !peerId || peerId === me.id) return null;

  try {
    await connectToDatabase();
    const u = await User.findById(peerId)
      .select('name avatar lastSeenAt')
      .lean<{ _id: unknown; name: string; avatar?: string; lastSeenAt?: Date } | null>();
    if (!u) return null;
    const blocked = await isBlockedEitherWay(me.id, peerId);
    return {
      user: {
        id: idOf(u),
        name: u.name,
        avatar: u.avatar,
        online: isOnline(u.lastSeenAt),
        lastSeenAt: u.lastSeenAt ? new Date(u.lastSeenAt).toISOString() : undefined,
      },
      blockedByMe: blocked.byMe,
      blockedMe: blocked.me,
    };
  } catch (err) {
    console.error('[getPeerProfile] Error:', err);
    return null;
  }
}

export async function getPeerMessages(peerId: string): Promise<BaseMessageDTO[]> {
  const me = await currentUser();
  if (!me || !peerId || peerId === me.id) return [];

  try {
    await connectToDatabase();
    const conversationId = peerConversationId(me.id, peerId);
    const latest = await DirectMessage.find({ conversationId }).sort({ createdAt: -1 }).limit(500).lean();
    const messages = latest.reverse();

    // فتح المحادثة = قراءة الرسائل الواردة (✓✓ عند الطرف الآخر)
    await DirectMessage.updateMany(
      { conversationId, recipientId: me.id, readAt: { $exists: false } },
      { $set: { readAt: new Date() } }
    );

    const hidden = await hiddenIdSet(me.id, 'peer', messages.map((m) => String(m._id)));
    return messages.filter((m) => !hidden.has(String(m._id))).map((m) =>
      toBaseDTO(
        { ...(m as object), senderRole: 'student' } as unknown as Parameters<typeof toBaseDTO>[0],
        me.id,
        m.senderId === me.id ? !!m.readAt : undefined
      )
    );
  } catch (err) {
    console.error('[getPeerMessages] Error:', err);
    return [];
  }
}

export async function sendPeerMessage(
  peerId: string,
  text: string,
  attachment?: { url: string; type: 'image' | 'audio' | 'file'; name?: string; albumId?: string },
  replyToId?: string
): Promise<{ success: boolean; error?: string; message?: BaseMessageDTO }> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول لإرسال رسالة' };
  if (!peerId || peerId === me.id) return { success: false, error: 'لا يمكنك مراسلة نفسك' };

  const trimmed = text.trim();
  if (!trimmed && !attachment) return { success: false, error: 'لا يمكن إرسال رسالة فارغة' };
  if (trimmed.length > 4000) return { success: false, error: 'الرسالة طويلة جدًا' };
  if (attachment && !isValidAttachment(attachment)) return { success: false, error: 'مرفق غير صالح' };

  try {
    await connectToDatabase();

    const peer = await User.findById(peerId).select('name email role').lean<{ email: string; role?: string } | null>();
    if (!peer) return { success: false, error: 'هذا الطالب غير موجود' };
    const staff = await excludedStaffEmails();
    if (peer.role === 'manager' || peer.role === 'supervisor' || staff.includes(peer.email)) {
      return { success: false, error: 'للتواصل مع المدرب استخدم محادثة المدرب' };
    }

    const blocked = await isBlockedEitherWay(me.id, peerId);
    if (blocked.byMe) return { success: false, error: 'قمت بحظر هذا الطالب — ألغِ الحظر لإرسال رسالة' };
    if (blocked.me) return { success: false, error: 'لا يمكنك مراسلة هذا الطالب' };

    // حماية بسيطة من الإغراق (Spam)
    const recent = await DirectMessage.countDocuments({
      senderId: me.id,
      createdAt: { $gt: new Date(Date.now() - SEND_RATE_WINDOW_MS) },
    });
    if (recent >= SEND_RATE_MAX) return { success: false, error: 'رسائلك سريعة جدًا، انتظر لحظات' };

    if (attachment?.type === 'image') {
      const quota = await consumeImageQuota(me.id);
      if (!quota.ok) return { success: false, error: quota.error };
    }

    const conversationId = peerConversationId(me.id, peerId);

    let replyTo;
    if (replyToId) {
      const orig = await DirectMessage.findOne({ _id: replyToId, conversationId }).lean();
      if (orig) replyTo = buildReplyRef(orig as unknown as Parameters<typeof buildReplyRef>[0]);
    }

    const created = await DirectMessage.create({
      conversationId,
      senderId: me.id,
      recipientId: peerId,
      senderName: me.name,
      senderAvatar: me.avatar,
      text: trimmed,
      attachmentUrl: attachment?.url,
      attachmentType: attachment?.type,
      attachmentName: attachment?.name,
      albumId: attachment?.type === 'image' ? attachment.albumId : undefined,
      replyTo,
    });

    return {
      success: true,
      message: toBaseDTO({ ...created.toObject(), senderRole: 'student' }, me.id, false),
    };
  } catch (err) {
    console.error('[sendPeerMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال الرسالة' };
  }
}

export async function deletePeerMessage(messageId: string): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };

  try {
    await connectToDatabase();
    const message = await DirectMessage.findById(messageId);
    if (!message) return { success: false, error: 'الرسالة غير موجودة' };
    if (message.senderId !== me.id) return { success: false, error: 'غير مصرح لك بحذف هذه الرسالة' };

    message.deleted = true;
    message.text = '';
    message.attachmentUrl = undefined;
    message.attachmentType = undefined;
    message.attachmentName = undefined;
    message.reactions = [];
    await message.save();
    return { success: true };
  } catch (err) {
    console.error('[deletePeerMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الرسالة' };
  }
}

export async function setPeerBlocked(peerId: string, blocked: boolean): Promise<ActionResult> {
  const me = await currentUser();
  if (!me || !peerId || peerId === me.id) return { success: false, error: 'طلب غير صالح' };

  try {
    await connectToDatabase();
    if (blocked) {
      await ChatBlock.updateOne({ blockerId: me.id, blockedId: peerId }, { $setOnInsert: {} }, { upsert: true });
    } else {
      await ChatBlock.deleteOne({ blockerId: me.id, blockedId: peerId });
    }
    return { success: true };
  } catch (err) {
    console.error('[setPeerBlocked] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

// ------------------------------------------------------------
// ميزات مشتركة على الرسائل: ريأكشن / تعديل / تثبيت
// ------------------------------------------------------------
/** شكل مشترك للمستندات الثلاثة (Message / GroupMessage / DirectMessage) */
interface ChatDoc {
  senderId: string;
  studentId?: string;
  courseId?: string;
  recipientId?: string;
  senderName?: string;
  text?: string;
  attachmentUrl?: string;
  attachmentType?: 'image' | 'audio' | 'file';
  attachmentName?: string;
  forwarded?: boolean;
  forwardedFrom?: string;
  deleted?: boolean;
  edited?: boolean;
  reactions?: { emoji: string; userIds: string[] }[];
  set(path: string, value: unknown): unknown;
  save(): Promise<unknown>;
}

type AccessibleDoc = { doc: ChatDoc; trainer: boolean };

/** يجلب الرسالة ويتحقق أن المستخدم له حق الوصول إليها حسب نوع المحادثة */
async function loadAccessibleMessage(
  kind: ChatKind,
  messageId: string,
  userId: string
): Promise<AccessibleDoc | { error: string }> {
  const trainer = await isCurrentUserChatTrainer();

  if (kind === 'dm') {
    const doc = (await Message.findById(messageId)) as ChatDoc | null;
    if (!doc) return { error: 'الرسالة غير موجودة' };
    if (!trainer && doc.studentId !== userId) return { error: 'غير مصرح' };
    return { doc, trainer };
  }

  if (kind === 'group') {
    const doc = (await GroupMessage.findById(messageId)) as ChatDoc | null;
    if (!doc) return { error: 'الرسالة غير موجودة' };
    if (!trainer) {
      if (!(await isGroupMember(userId, doc.courseId as string))) return { error: 'غير مصرح' };
    }
    return { doc, trainer };
  }

  const doc = (await DirectMessage.findById(messageId)) as ChatDoc | null;
  if (!doc) return { error: 'الرسالة غير موجودة' };
  if (doc.senderId !== userId && doc.recipientId !== userId) return { error: 'غير مصرح' };
  return { doc, trainer };
}

export async function toggleMessageReaction(
  kind: ChatKind,
  messageId: string,
  emoji: string
): Promise<{ success: boolean; error?: string; reactions?: ChatReactionDTO[] }> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };
  if (!isAllowedEmoji(emoji)) return { success: false, error: 'ريأكشن غير مسموح' };

  try {
    await connectToDatabase();
    const found = await loadAccessibleMessage(kind, messageId, me.id);
    if ('error' in found) return { success: false, error: found.error };
    const { doc } = found;
    if (doc.deleted) return { success: false, error: 'الرسالة محذوفة' };

    if (kind === 'peer') {
      const peerId = (doc.senderId === me.id ? doc.recipientId : doc.senderId) as string;
      const blocked = await isBlockedEitherWay(me.id, peerId);
      if (blocked.byMe || blocked.me) return { success: false, error: 'لا يمكن التفاعل في هذه المحادثة' };
    }

    const current = (doc.reactions || []).map((r) => ({
      emoji: r.emoji,
      userIds: [...r.userIds],
    }));
    const next = applyReactionToggle(current, me.id, emoji);
    doc.set('reactions', next);
    await doc.save();

    return { success: true, reactions: mapReactions(next, me.id) };
  } catch (err) {
    console.error('[toggleMessageReaction] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

export async function editChatMessage(
  kind: ChatKind,
  messageId: string,
  text: string
): Promise<{ success: boolean; error?: string; text?: string }> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };

  const trimmed = text.trim();
  if (trimmed.length > 4000) return { success: false, error: 'الرسالة طويلة جدًا' };

  try {
    await connectToDatabase();
    const found = await loadAccessibleMessage(kind, messageId, me.id);
    if ('error' in found) return { success: false, error: found.error };
    const { doc } = found;

    if (doc.senderId !== me.id) return { success: false, error: 'يمكنك تعديل رسائلك فقط' };
    if (doc.deleted) return { success: false, error: 'الرسالة محذوفة' };
    if (!trimmed && !doc.attachmentUrl) return { success: false, error: 'لا يمكن ترك الرسالة فارغة' };
    if (trimmed === (doc.text || '')) return { success: true, text: trimmed };

    doc.text = trimmed;
    doc.edited = true;
    await doc.save();
    return { success: true, text: trimmed };
  } catch (err) {
    console.error('[editChatMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تعديل الرسالة' };
  }
}

/** تثبيت/إلغاء تثبيت رسالة في جروب الدورة — للمدرب فقط (رسالة واحدة مثبّتة لكل جروب) */
export async function setGroupMessagePinned(messageId: string, pinned: boolean): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };

  try {
    await connectToDatabase();
    const trainer = await isCurrentUserChatTrainer();
    if (!trainer) return { success: false, error: 'التثبيت متاح للمدرب فقط' };

    const msg = await GroupMessage.findById(messageId);
    if (!msg) return { success: false, error: 'الرسالة غير موجودة' };
    if (msg.deleted) return { success: false, error: 'الرسالة محذوفة' };

    if (pinned) {
      await GroupMessage.updateMany({ courseId: msg.courseId, pinned: true }, { $set: { pinned: false } });
    }
    msg.pinned = pinned;
    await msg.save();
    return { success: true };
  } catch (err) {
    console.error('[setGroupMessagePinned] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

// ------------------------------------------------------------
// إعادة التوجيه / الإخفاء النهائي / الحذف النهائي
// ------------------------------------------------------------
function modelFor(kind: ChatKind) {
  return kind === 'dm' ? Message : kind === 'group' ? GroupMessage : DirectMessage;
}

/** الوجهات المتاحة لإعادة توجيه رسالة */
export async function getForwardTargets(): Promise<ForwardTargetDTO[]> {
  const me = await currentUser();
  if (!me) return [];
  try {
    await connectToDatabase();
    const trainer = await isCurrentUserChatTrainer();
    if (trainer) {
      const [courses, convs] = await Promise.all([getMyGroupCourses(), getAdminConversations()]);
      return [
        ...courses.map((c) => ({ key: `group:${c.courseId}`, kind: 'group' as const, title: c.courseTitle, avatar: c.thumbnail })),
        ...convs.map((c) => ({ key: `student:${c.studentId}`, kind: 'student' as const, title: c.studentName })),
      ];
    }
    const { items } = await getChatInbox();
    return items.map((i) => ({
      key: i.key,
      kind: i.kind === 'trainer' ? ('trainer' as const) : i.kind,
      title: i.title,
      avatar: i.avatar,
    }));
  } catch (err) {
    console.error('[getForwardTargets] Error:', err);
    return [];
  }
}

/** إعادة توجيه نسخة من رسالة إلى محادثة أخرى (مع وسم "معاد توجيهها") */
export async function forwardMessage(
  kind: ChatKind,
  messageId: string,
  targetKey: string,
  albumId?: string
): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };

  try {
    await connectToDatabase();
    const found = await loadAccessibleMessage(kind, messageId, me.id);
    if ('error' in found) return { success: false, error: found.error };
    const { doc, trainer } = found;
    if (doc.deleted) return { success: false, error: 'لا يمكن إعادة توجيه رسالة محذوفة' };

    const text = doc.text || '';
    const attachment =
      doc.attachmentUrl && doc.attachmentType
        ? { url: doc.attachmentUrl, type: doc.attachmentType, name: doc.attachmentName, albumId: doc.attachmentType === 'image' ? albumId : undefined }
        : undefined;
    if (!text && !attachment) return { success: false, error: 'لا يوجد محتوى لإعادة توجيهه' };
    const from = doc.forwarded && doc.forwardedFrom ? doc.forwardedFrom : doc.senderName || 'مستخدم';

    let result: { success: boolean; error?: string; message?: { id: string } };
    let targetKind: ChatKind;
    if (targetKey === 'trainer') {
      if (trainer) return { success: false, error: 'وجهة غير صالحة' };
      targetKind = 'dm';
      result = await sendChatMessage(text, undefined, attachment);
    } else if (targetKey.startsWith('student:')) {
      if (!trainer) return { success: false, error: 'وجهة غير صالحة' };
      targetKind = 'dm';
      result = await sendChatMessage(text, targetKey.slice(8), attachment);
    } else if (targetKey.startsWith('group:')) {
      targetKind = 'group';
      result = await sendGroupMessage(targetKey.slice(6), text, attachment);
    } else if (targetKey.startsWith('peer:')) {
      targetKind = 'peer';
      result = await sendPeerMessage(targetKey.slice(5), text, attachment);
    } else {
      return { success: false, error: 'وجهة غير صالحة' };
    }

    if (!result.success || !result.message) return { success: false, error: result.error || 'تعذرت إعادة التوجيه' };
    await modelFor(targetKind).updateOne({ _id: result.message.id }, { $set: { forwarded: true, forwardedFrom: from } });
    return { success: true };
  } catch (err) {
    console.error('[forwardMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إعادة التوجيه' };
  }
}

/** إخفاء رسالة محذوفة عن المستخدم نفسه نهائيًا (لا يتأثر الآخرون) */
export async function hideDeletedMessage(kind: ChatKind, messageId: string): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };
  try {
    await connectToDatabase();
    const found = await loadAccessibleMessage(kind, messageId, me.id);
    if ('error' in found) return { success: false, error: found.error };
    if (!found.doc.deleted) return { success: false, error: 'يمكن إخفاء الرسائل المحذوفة فقط' };
    await ChatHiddenMessage.updateOne({ userId: me.id, kind, messageId }, { $setOnInsert: {} }, { upsert: true });
    return { success: true };
  } catch (err) {
    console.error('[hideDeletedMessage] Error:', err);
    return { success: false, error: 'حدث خطأ، حاول مرة أخرى' };
  }
}

/** حذف نهائي لرسالة محذوفة من قاعدة البيانات للجميع — لصاحبها أو للمدير (ولصاحبها فقط في محادثات الطلاب) */
export async function purgeDeletedMessage(kind: ChatKind, messageId: string): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };
  try {
    await connectToDatabase();
    const found = await loadAccessibleMessage(kind, messageId, me.id);
    if ('error' in found) return { success: false, error: found.error };
    const { doc, trainer } = found;
    if (!doc.deleted) return { success: false, error: 'احذف الرسالة أولاً ثم احذفها نهائيًا' };

    // الطالب يحذف رسائله فقط — وحده مدرب الدردشة يحذف رسائل غيره (في المدرب والجروبات)
    const allowed = doc.senderId === me.id || (kind !== 'peer' && trainer);
    if (!allowed) return { success: false, error: 'غير مصرح لك بالحذف النهائي' };

    await modelFor(kind).deleteOne({ _id: messageId });
    await ChatHiddenMessage.deleteMany({ kind, messageId });
    return { success: true };
  } catch (err) {
    console.error('[purgeDeletedMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء الحذف النهائي' };
  }
}

/** الحصة اليومية للصور: الطالب 5 كل 24 ساعة، والمدير/المدرب بلا حد */
export async function getImageQuota(): Promise<{ unlimited: boolean; limit: number; remaining: number }> {
  const me = await currentUser();
  if (!me) return { unlimited: false, limit: 5, remaining: 0 };
  try {
    await connectToDatabase();
    const q = await getImageQuotaFor(me.id);
    return { unlimited: q.unlimited, limit: q.limit, remaining: q.unlimited ? 999 : q.remaining };
  } catch {
    return { unlimited: false, limit: 5, remaining: 0 };
  }
}

/** إبلاغ المدير عن رسالة (يظهر في لوحة المدير وفي جرس إشعاراته) */
export async function reportChatMessage(
  kind: ChatKind,
  messageId: string,
  reason: ChatReportReason,
  note?: string
): Promise<ActionResult> {
  const me = await currentUser();
  if (!me) return { success: false, error: 'يجب تسجيل الدخول' };
  if (!['abuse', 'spam', 'inappropriate', 'other'].includes(reason)) return { success: false, error: 'سبب غير صالح' };

  try {
    await connectToDatabase();
    const found = await loadAccessibleMessage(kind, messageId, me.id);
    if ('error' in found) return { success: false, error: found.error };
    const { doc, trainer } = found;
    if (trainer) return { success: false, error: 'الإبلاغ متاح للطلاب فقط' };
    if (doc.deleted) return { success: false, error: 'الرسالة محذوفة' };
    if (doc.senderId === me.id) return { success: false, error: 'لا يمكنك الإبلاغ عن رسالتك' };

    const recent = await ChatReport.countDocuments({
      reporterId: me.id,
      createdAt: { $gt: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recent >= 10) return { success: false, error: 'تجاوزت الحد المسموح من البلاغات، حاول لاحقًا' };

    const existing = await ChatReport.findOne({ reporterId: me.id, kind, messageId }).select('_id').lean();
    if (existing) return { success: true };

    let courseTitle: string | undefined;
    if (kind === 'group' && doc.courseId) {
      const c = await Course.findById(doc.courseId).select('title').lean<{ title: string } | null>();
      courseTitle = c?.title;
    }

    await ChatReport.create({
      kind,
      messageId,
      courseId: kind === 'group' ? doc.courseId : undefined,
      courseTitle,
      studentId: kind === 'dm' ? doc.studentId : undefined,
      reporterId: me.id,
      reporterName: me.name,
      reportedUserId: doc.senderId,
      reportedUserName: doc.senderName || 'مستخدم',
      snapshotText: (doc.text || '').slice(0, 1000),
      snapshotAttachmentType: doc.attachmentType,
      snapshotAttachmentUrl: doc.attachmentUrl,
      reason,
      note: note?.trim().slice(0, 500) || undefined,
    });
    return { success: true };
  } catch (err) {
    console.error('[reportChatMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال البلاغ' };
  }
}
