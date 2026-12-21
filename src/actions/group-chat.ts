'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { GroupMessage } from '@/models/GroupMessage';
import { Course } from '@/models/Course';
import { Enrollment } from '@/models/Enrollment';
import { User } from '@/models/User';
import { ChatReadState } from '@/models/ChatReadState';
import { isCurrentUserChatTrainer, getActiveChatTrainerEmail } from '@/actions/managers';
import { isCurrentUserAdmin } from '@/actions/site-content';
import type { BaseMessageDTO } from '@/types/chat';
import { ONLINE_WINDOW_MS } from '@/types/chat';
import { toBaseDTO, buildReplyRef, isValidAttachment } from '@/lib/chat-mapper';
import { effectiveMemberIds, isGroupMember, myGroupCourseIds } from '@/lib/group-access';
import { GroupMemberOverride } from '@/models/GroupMemberOverride';
import { hiddenIdSet } from '@/lib/chat-hidden';
import { consumeImageQuota } from '@/lib/chat-limits';

// ============================================================
// Group chat actions — جروب دردشة لكل دورة (المدرب + الطلاب المشتركين فقط)
// ============================================================

/** رسالة في جروب دورة — الشكل الموحّد لكل أنواع الرسائل */
export type GroupMessageDTO = BaseMessageDTO;

export interface GroupCourseSummaryDTO {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  thumbnail?: string;
  memberCount: number;
}

export interface GroupMemberDTO {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'student' | 'admin';
  /** متصل الآن (آخر نبضة خلال دقيقتين ونصف) */
  online?: boolean;
}

/** يتحقق إن الطالب مشترك فعليًا في الدورة، أو إن المستخدم هو المدرب */
async function canAccessGroup(courseId: string): Promise<{ ok: boolean; admin: boolean; viewOnly: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, admin: false, viewOnly: false };

  const trainer = await isCurrentUserChatTrainer();
  if (trainer) return { ok: true, admin: true, viewOnly: false };

  if (await isGroupMember(session.user.id, courseId)) return { ok: true, admin: false, viewOnly: false };

  // أي مدير يستطيع فتح الجروب للمشاهدة والإدارة (إزالة/إضافة أعضاء) دون المشاركة فيه
  if (await isCurrentUserAdmin()) return { ok: true, admin: false, viewOnly: true };
  return { ok: false, admin: false, viewOnly: false };
}

/** قائمة كل الدورات (جروباتها) المتاحة للمستخدم الحالي — الطالب يرى دوراته فقط، المدرب يرى كل الدورات التي لها مشتركين */
export async function getMyGroupCourses(asAdmin = false): Promise<GroupCourseSummaryDTO[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    await connectToDatabase();
    // المدرب يرى كل الجروبات دائمًا، وأي مدير يراها عند طلبها من لوحة المدير (asAdmin)
    const admin = (await isCurrentUserChatTrainer()) || (asAdmin && (await isCurrentUserAdmin()));

    if (admin) {
      const enrolledCourseIds: string[] = await Enrollment.distinct('courseId');
      const addedCourseIds: string[] = await GroupMemberOverride.distinct('courseId', { mode: 'added' });
      const courseIds = Array.from(new Set([...enrolledCourseIds, ...addedCourseIds]));
      const countEntries = await Promise.all(
        courseIds.map(async (id) => [id, (await effectiveMemberIds(id)).length] as const)
      );
      const countMap = new Map<string, number>(countEntries);
      const courses = await Course.find({ _id: { $in: courseIds } })
        .select('title slug thumbnail')
        .lean();
      return courses.map((c) => ({
        courseId: (c._id as { toString(): string }).toString(),
        courseTitle: c.title,
        courseSlug: c.slug,
        thumbnail: c.thumbnail,
        memberCount: countMap.get((c._id as { toString(): string }).toString()) || 0,
      }));
    }

    const courseIds = await myGroupCourseIds(session.user.id);
    if (courseIds.length === 0) return [];

    const courses = await Course.find({ _id: { $in: courseIds } })
      .select('title slug thumbnail')
      .lean();
    const countEntries = await Promise.all(
      courseIds.map(async (id) => [id, (await effectiveMemberIds(id)).length] as const)
    );
    const countMap = new Map<string, number>(countEntries);

    return courses.map((c) => ({
      courseId: (c._id as { toString(): string }).toString(),
      courseTitle: c.title,
      courseSlug: c.slug,
      thumbnail: c.thumbnail,
      memberCount: countMap.get((c._id as { toString(): string }).toString()) || 0,
    }));
  } catch (err) {
    console.error('[getMyGroupCourses] Error:', err);
    return [];
  }
}

/** أعضاء جروب دورة معيّنة — المدرب + كل الطلاب المشتركين (بدون إيميلات للطلاب العاديين) */
export async function getGroupMembers(courseId: string): Promise<GroupMemberDTO[]> {
  await connectToDatabase();
  const access = await canAccessGroup(courseId);
  if (!access.ok) return [];
  const members = await loadGroupMembers(courseId);
  // الإيميل يظهر للمدرب فقط — الطلاب لا يرون إيميلات بعضهم
  // الإيميل يظهر لكل المدراء (وليس للطلاب)
  const showEmail = access.admin || access.viewOnly || (await isCurrentUserAdmin());
  return showEmail ? members : members.map((m) => ({ ...m, email: '' }));
}

async function loadGroupMembers(courseId: string): Promise<GroupMemberDTO[]> {
  try {
    await connectToDatabase();
    const userIds = await effectiveMemberIds(courseId);
    const students = await User.find({ _id: { $in: userIds } })
      .select('name email avatar lastSeenAt')
      .lean();

    const now = Date.now();
    const members: GroupMemberDTO[] = students.map((s) => ({
      id: (s._id as { toString(): string }).toString(),
      name: s.name,
      email: s.email,
      avatar: s.avatar,
      role: 'student',
      online: !!s.lastSeenAt && now - new Date(s.lastSeenAt as Date).getTime() < ONLINE_WINDOW_MS,
    }));

    const trainerEmail = await getActiveChatTrainerEmail();
    if (trainerEmail) {
      const adminUser = await User.findOne({ email: trainerEmail }).select('name email avatar lastSeenAt').lean<{
        _id: unknown;
        name: string;
        email: string;
        avatar?: string;
        lastSeenAt?: Date;
      } | null>();
      if (adminUser) {
        members.unshift({
          id: (adminUser._id as { toString(): string }).toString(),
          name: adminUser.name,
          email: adminUser.email,
          avatar: adminUser.avatar,
          role: 'admin',
          online: !!adminUser.lastSeenAt && now - new Date(adminUser.lastSeenAt).getTime() < ONLINE_WINDOW_MS,
        });
      }
    }

    return members;
  } catch (err) {
    console.error('[getGroupMembers] Error:', err);
    return [];
  }
}

/** يبعت إشعار بريد إلكتروني لكل أعضاء الجروب (ما عدا المرسل) عبر n8n webhook */
async function notifyGroupMembersByEmail(params: {
  courseId: string;
  courseTitle: string;
  senderId: string;
  senderName: string;
  text: string;
}) {
  const webhookUrl = process.env.N8N_GROUP_MESSAGE_WEBHOOK_URL;
  if (!webhookUrl) return;

  try {
    const members = await loadGroupMembers(params.courseId);
    const recipients = members
      .filter((m) => m.id !== params.senderId)
      .map((m) => ({ name: m.name, email: m.email }));

    if (recipients.length === 0) return;

    const groupUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/chat?c=group:${params.courseId}`;

    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        courseId: params.courseId,
        courseTitle: params.courseTitle,
        senderName: params.senderName,
        text: params.text || '(مرفق)',
        groupUrl,
        recipients,
      }),
    });
  } catch (err) {
    // لا نفشل إرسال الرسالة نفسها لو فشل إرسال إشعارات الإيميل
    console.error('[notifyGroupMembersByEmail] Error:', err);
  }
}

/** إرسال رسالة في جروب دورة (نص و/أو مرفق صورة/تسجيل صوتي) */
export async function sendGroupMessage(
  courseId: string,
  text: string,
  attachment?: { url: string; type: 'image' | 'audio' | 'file'; name?: string; albumId?: string },
  replyToId?: string,
  mentionIds?: string[]
): Promise<{ success: boolean; error?: string; message?: GroupMessageDTO }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول لإرسال رسالة' };
  }

  const trimmed = text.trim();
  if (!trimmed && !attachment) {
    return { success: false, error: 'لا يمكن إرسال رسالة فارغة' };
  }
  if (attachment && !isValidAttachment(attachment)) {
    return { success: false, error: 'مرفق غير صالح' };
  }
  if (trimmed.length > 4000) {
    return { success: false, error: 'الرسالة طويلة جدًا' };
  }

  try {
    await connectToDatabase();
    const access = await canAccessGroup(courseId);
    if (!access.ok) {
      return { success: false, error: 'أنت غير مشترك في هذه الدورة' };
    }
    if (access.viewOnly) {
      return { success: false, error: 'يمكنك مشاهدة الجروب وإدارة أعضائه فقط — المشاركة للمدرب والطلاب' };
    }

    const senderRole: 'student' | 'admin' = access.admin ? 'admin' : 'student';
    const senderName = access.admin ? session.user.name || 'المدرب' : session.user.name || 'طالب';

    if (attachment?.type === 'image') {
      const quota = await consumeImageQuota(session.user.id);
      if (!quota.ok) return { success: false, error: quota.error };
    }

    // الإشارة بـ @: نقبل فقط أعضاء الجروب الفعليين (حتى 10) ونحفظ أسماءهم وقت الإرسال
    let mentions: { id: string; name: string }[] = [];
    if (mentionIds && mentionIds.length > 0) {
      const wanted = new Set(mentionIds.slice(0, 10));
      const members = await loadGroupMembers(courseId);
      mentions = members.filter((m) => wanted.has(m.id) && m.id !== session.user.id).map((m) => ({ id: m.id, name: m.name }));
    }

    let replyTo;
    if (replyToId) {
      const orig = await GroupMessage.findOne({ _id: replyToId, courseId }).lean();
      if (orig) replyTo = buildReplyRef(orig as unknown as Parameters<typeof buildReplyRef>[0]);
    }

    const created = await GroupMessage.create({
      courseId,
      senderId: session.user.id,
      senderRole,
      senderName,
      senderAvatar: session.user.avatar || undefined,
      text: trimmed,
      attachmentUrl: attachment?.url,
      attachmentType: attachment?.type,
      attachmentName: attachment?.name,
      albumId: attachment?.type === 'image' ? attachment.albumId : undefined,
      mentions,
      replyTo,
    });

    // إرسال رسالة = قراءة للجروب حتى لا تُحسب رسائلي كغير مقروءة
    await ChatReadState.updateOne(
      { userId: session.user.id, key: `group:${courseId}` },
      { $set: { lastReadAt: new Date() } },
      { upsert: true }
    );

    const course = await Course.findById(courseId).select('title').lean<{ title: string } | null>();
    // fire-and-forget: لا ننتظر انتهاءه حتى لا يبطّئ رد الإرسال على المستخدم
    notifyGroupMembersByEmail({
      courseId,
      courseTitle: course?.title || 'الدورة',
      senderId: session.user.id,
      senderName,
      text: trimmed,
    });

    return {
      success: true,
      message: toBaseDTO(created.toObject(), session.user.id),
    };
  } catch (err) {
    console.error('[sendGroupMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال الرسالة' };
  }
}

/** جلب رسائل جروب دورة معيّنة — يتحقق أولًا إن المستخدم عضو في الجروب */
export async function getGroupMessages(courseId: string): Promise<GroupMessageDTO[]> {
  try {
    await connectToDatabase();
    const access = await canAccessGroup(courseId);
    if (!access.ok) return [];

    const session = await auth();
    const userId = session?.user?.id || '';

    // الاستعلام يجلب آخر 500 رسالة (الأحدث أولًا ثم نعكسها) حتى لا تضيع الرسائل الجديدة في الجروبات الطويلة
    const latest = await GroupMessage.find({ courseId }).sort({ createdAt: -1 }).limit(500).lean();
    const messages = latest.reverse();

    // فتح الجروب = قراءته (يتصفّر عدّاد غير المقروء)
    if (userId) {
      await ChatReadState.updateOne(
        { userId, key: `group:${courseId}` },
        { $set: { lastReadAt: new Date() } },
        { upsert: true }
      );
    }

    const hidden = await hiddenIdSet(userId, 'group', messages.map((m) => String(m._id)));
    return messages.filter((m) => !hidden.has(String(m._id))).map((m) => toBaseDTO(m as unknown as Parameters<typeof toBaseDTO>[0], userId));
  } catch (err) {
    console.error('[getGroupMessages] Error:', err);
    return [];
  }
}

/**
 * حذف رسالة من جروب الدورة — يمكن لمرسل الرسالة نفسه حذفها، وكذلك المدير يمكنه حذف أي رسالة.
 * حذف ناعم (Soft delete): يُمسح نص/مرفق الرسالة مع الإبقاء على مكانها في المحادثة
 * حتى لا يتغيّر ترتيب أو استقرار باقي الرسائل.
 */
export async function deleteGroupMessage(messageId: string): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول' };
  }

  try {
    await connectToDatabase();
    const admin = await isCurrentUserChatTrainer();

    const message = await GroupMessage.findById(messageId);
    if (!message) {
      return { success: false, error: 'الرسالة غير موجودة' };
    }

    const isOwner = message.senderId === session.user.id;
    if (!isOwner && !admin) {
      return { success: false, error: 'غير مصرح لك بحذف هذه الرسالة' };
    }

    message.deleted = true;
    message.text = '';
    message.attachmentUrl = undefined;
    message.attachmentType = undefined;
    message.attachmentName = undefined;
    await message.save();

    return { success: true };
  } catch (err) {
    console.error('[deleteGroupMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الرسالة' };
  }
}
