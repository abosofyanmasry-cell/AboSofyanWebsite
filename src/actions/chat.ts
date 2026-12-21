'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Message } from '@/models/Message';
import { User } from '@/models/User';
import { isCurrentUserChatTrainer, getActiveChatTrainerName } from '@/actions/managers';
import type { BaseMessageDTO } from '@/types/chat';
import { toBaseDTO, buildReplyRef, isValidAttachment } from '@/lib/chat-mapper';
import { hiddenIdSet } from '@/lib/chat-hidden';
import { consumeImageQuota } from '@/lib/chat-limits';

// ============================================================
// Chat actions — دردشة نصية بين الطالب والمدرب فقط
// ============================================================

/** رسالة في محادثة الطالب مع المدرب — الشكل الموحّد لكل أنواع الرسائل */
export type ChatMessageDTO = BaseMessageDTO;

export interface ConversationSummaryDTO {
  studentId: string;
  studentName: string;
  studentEmail: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

/** إرسال رسالة نصية — الطالب يرسل للمدرب، والمدرب يرسل لطالب محدد */
export async function sendChatMessage(
  text: string,
  targetStudentId?: string,
  attachment?: { url: string; type: 'image' | 'audio' | 'file'; name?: string; albumId?: string },
  replyToId?: string
): Promise<{ success: boolean; error?: string; message?: ChatMessageDTO }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول لإرسال رسالة' };
  }

  if (attachment && !isValidAttachment(attachment)) {
    return { success: false, error: 'مرفق غير صالح' };
  }
  const trimmed = text.trim();
  if (!trimmed && !attachment) {
    return { success: false, error: 'لا يمكن إرسال رسالة فارغة' };
  }
  if (trimmed.length > 4000) {
    return { success: false, error: 'الرسالة طويلة جدًا' };
  }

  try {
    await connectToDatabase();
    const admin = await isCurrentUserChatTrainer();

    let studentId: string;
    const senderRole: 'student' | 'admin' = admin ? 'admin' : 'student';
    const senderName = admin ? session.user.name || 'المدرب' : session.user.name || 'طالب';

    if (admin) {
      if (!targetStudentId) {
        return { success: false, error: 'لم يتم تحديد الطالب' };
      }
      studentId = targetStudentId;
    } else {
      studentId = session.user.id;
    }

    if (attachment?.type === 'image') {
      const quota = await consumeImageQuota(session.user.id);
      if (!quota.ok) return { success: false, error: quota.error };
    }

    // الرد على رسالة: لازم تكون من نفس المحادثة
    let replyTo;
    if (replyToId) {
      const orig = await Message.findOne({ _id: replyToId, studentId }).lean();
      if (orig) replyTo = buildReplyRef(orig as unknown as Parameters<typeof buildReplyRef>[0]);
    }

    const created = await Message.create({
      studentId,
      senderId: session.user.id,
      senderRole,
      senderName,
      text: trimmed,
      attachmentUrl: attachment?.url,
      attachmentType: attachment?.type,
      attachmentName: attachment?.name,
      albumId: attachment?.type === 'image' ? attachment.albumId : undefined,
      replyTo,
      readByAdmin: senderRole === 'admin',
      readByStudent: senderRole === 'student',
    });

    return {
      success: true,
      message: toBaseDTO(created.toObject(), session.user.id, false),
    };
  } catch (err) {
    console.error('[sendChatMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال الرسالة' };
  }
}

/**
 * جلب رسائل محادثة معيّنة.
 * الطالب: يجلب محادثته الخاصة تلقائيًا (studentId غير مطلوب).
 * المدرب: يجب تمرير studentId للمحادثة المطلوبة.
 */
export async function getChatMessages(studentId?: string): Promise<ChatMessageDTO[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    await connectToDatabase();
    const admin = await isCurrentUserChatTrainer();

    let targetId: string;
    if (admin) {
      if (!studentId) return [];
      targetId = studentId;
    } else {
      targetId = session.user.id;
    }

    // آخر 500 رسالة (الأحدث أولًا ثم نعكسها) حتى لا تضيع الرسائل الجديدة في المحادثات الطويلة
    const latest = await Message.find({ studentId: targetId }).sort({ createdAt: -1 }).limit(500).lean();
    const messages = latest.reverse();

    // تعليم الرسائل كمقروءة حسب من يشاهد المحادثة الآن
    if (admin) {
      await Message.updateMany(
        { studentId: targetId, senderRole: 'student', readByAdmin: false },
        { $set: { readByAdmin: true } }
      );
    } else {
      await Message.updateMany(
        { studentId: targetId, senderRole: 'admin', readByStudent: false },
        { $set: { readByStudent: true } }
      );
    }

    // علامتا ✓✓: الرسالة اللي أرسلتها أنا وقرأها الطرف الآخر
    const hidden = await hiddenIdSet(session.user.id, 'dm', messages.map((m) => String(m._id)));
    return messages.filter((m) => !hidden.has(String(m._id))).map((m) => {
      const mine = m.senderId === session.user.id;
      const readByOther = mine ? (m.senderRole === 'admin' ? !!m.readByStudent : !!m.readByAdmin) : undefined;
      return toBaseDTO(m as unknown as Parameters<typeof toBaseDTO>[0], session.user.id, readByOther);
    });
  } catch (err) {
    console.error('[getChatMessages] Error:', err);
    return [];
  }
}

/**
 * حذف رسالة — يمكن لمرسل الرسالة نفسه حذفها، وكذلك المدير يمكنه حذف أي رسالة.
 * حذف ناعم (Soft delete): يُمسح نص/مرفق الرسالة مع الإبقاء على مكانها في المحادثة
 * حتى لا يتغيّر ترتيب أو استقرار باقي الرسائل.
 */
export async function deleteChatMessage(messageId: string): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول' };
  }

  try {
    await connectToDatabase();
    const admin = await isCurrentUserChatTrainer();

    const message = await Message.findById(messageId);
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
    console.error('[deleteChatMessage] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الرسالة' };
  }
}

/** اسم المدرب الحقيقي — يُستخدم في رأس شاشة الدردشة عند الطالب */
export async function getAdminDisplayName(): Promise<string> {
  return getActiveChatTrainerName();
}

export interface NotificationItemDTO {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  /** تاريخ الإشعار — يُستخدم لترتيب القائمة من الأحدث للأقدم */
  createdAt: string;
  /** false = لسه ماتشافتش (نقطة خضراء) — true = تم الاطلاع عليها بالفعل */
  read: boolean;
}

/** أقصى عدد إشعارات يتم عرضها لكل نوع (رسائل/تعليقات) — القديمة والجديدة كلها تفضل موجودة */
const NOTIFICATIONS_HISTORY_LIMIT = 30;

/**
 * إشعارات المستخدم الحالي — موحّدة للطالب والمدرب معًا.
 * تُستخدم في جرس الإشعارات بالهيدر (بدون Push، مجرد عداد داخل الموقع).
 * كل الإشعارات (القديمة والحديثة، المقروءة وغير المقروءة) تفضل موجودة في القائمة؛
 * الفرق الوحيد إن غير المقروءة بجوارها نقطة خضراء والمقروءة من غيرها.
 */
export async function getMyNotifications(): Promise<{ count: number; items: NotificationItemDTO[] }> {
  const session = await auth();
  if (!session?.user?.id) return { count: 0, items: [] };

  try {
    await connectToDatabase();
    const admin = await isCurrentUserChatTrainer();

    // إشعارات تعليقات الدروس — لكل طاقم الإشراف (مدراء ومشرفين)، مش بس مدرب الدردشة
    const { getStaffCommentNotifications } = await import('@/actions/lesson-comments');
    const commentNotifs = await getStaffCommentNotifications();

    // بلاغات الدردشة (للمدرب) وإشارات @ (للجميع)
    const { getChatExtraNotifications } = await import('@/actions/chat-reports');
    const extra = await getChatExtraNotifications();

    if (admin) {
      const conversations = await getAdminConversations();
      const conversationItems: NotificationItemDTO[] = conversations
        .slice(0, NOTIFICATIONS_HISTORY_LIMIT)
        .map((c) => ({
          id: c.studentId,
          title: c.studentName,
          subtitle: c.lastMessage,
          href: `/admin/messages?student=${c.studentId}`,
          createdAt: c.lastMessageAt,
          read: c.unreadCount === 0,
        }));

      const unreadMessagesCount = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

      const items = [...conversationItems, ...commentNotifs.items, ...extra.items].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      return {
        count: unreadMessagesCount + commentNotifs.count + extra.count,
        items,
      };
    }

    // الطالب: كل الرسائل الأخيرة اللي وصلت منه المدرب — القديمة والجديدة، المقروءة وغير المقروءة
    const recentMessages = (await Message.find({
      studentId: session.user.id,
      senderRole: 'admin',
    })
      .sort({ createdAt: -1 })
      .limit(NOTIFICATIONS_HISTORY_LIMIT)
      .lean()) as unknown as {
      _id: unknown;
      text: string;
      readByStudent: boolean;
      deleted: boolean;
      createdAt: Date;
    }[];

    const unreadMessagesCount = recentMessages.filter((m) => !m.readByStudent).length;

    if (recentMessages.length === 0 && commentNotifs.count === 0 && commentNotifs.items.length === 0 && extra.items.length === 0) {
      return { count: 0, items: [] };
    }

    const adminName = await getAdminDisplayName();
    const messageItems: NotificationItemDTO[] = recentMessages.map((m) => ({
      id: String(m._id),
      title: adminName,
      subtitle: m.deleted ? 'تم حذف الرسالة' : m.text || 'مرفق',
      href: '/chat?c=trainer',
      createdAt: (m.createdAt as Date).toISOString(),
      read: m.readByStudent,
    }));

    const items = [...messageItems, ...commentNotifs.items, ...extra.items].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return {
      count: unreadMessagesCount + commentNotifs.count + extra.count,
      items,
    };
  } catch (err) {
    console.error('[getMyNotifications] Error:', err);
    return { count: 0, items: [] };
  }
}

/** عدد الرسائل غير المقروءة للطالب الحالي (من المدرب) — لعرض شارة تنبيه */
export async function getUnreadChatCountForStudent(): Promise<number> {
  const session = await auth();
  if (!session?.user?.id) return 0;

  try {
    await connectToDatabase();
    return await Message.countDocuments({
      studentId: session.user.id,
      senderRole: 'admin',
      readByStudent: false,
    });
  } catch (err) {
    console.error('[getUnreadChatCountForStudent] Error:', err);
    return 0;
  }
}

/** قائمة كل المحادثات — للمدير فقط */
export async function getAdminConversations(): Promise<ConversationSummaryDTO[]> {
  const session = await auth();
  if (!session?.user?.id) return [];

  try {
    const admin = await isCurrentUserChatTrainer();
    if (!admin) return [];

    await connectToDatabase();

    // كان هنا تجميع كامل لمجموعة الرسائل مرتب بـ createdAt بدون فهرس (يُنفَّذ كل 5-30 ثانية)،
    // فصار استعلامين خفيفين يعتمدان على فهارس:
    //  1) آخر رسالة لكل طالب: ترتيب {studentId, createdAt:-1} يخدمه فهرس Message (DISTINCT_SCAN)
    //  2) غير المقروء: فهرس جزئي صغير يحوي غير المقروءة فقط
    const [lastByStudent, unreadByStudent] = await Promise.all([
      Message.aggregate([
        { $sort: { studentId: 1, createdAt: -1 } },
        {
          $group: {
            _id: '$studentId',
            lastMessage: { $first: '$text' },
            lastMessageAt: { $first: '$createdAt' },
          },
        },
      ]).allowDiskUse(true),
      Message.aggregate([
        { $match: { senderRole: 'student', readByAdmin: false } },
        { $group: { _id: '$studentId', unreadCount: { $sum: 1 } } },
      ]),
    ]);
    const unreadMap = new Map<string, number>(unreadByStudent.map((u) => [String(u._id), u.unreadCount as number]));
    const latest = lastByStudent
      .map((l) => ({ ...l, unreadCount: unreadMap.get(String(l._id)) ?? 0 }))
      .sort((a, b) => new Date(b.lastMessageAt as Date).getTime() - new Date(a.lastMessageAt as Date).getTime());

    const studentIds = latest.map((l) => l._id);
    const students = await User.find({ _id: { $in: studentIds } }).lean();
    const studentMap = new Map(students.map((s) => [(s._id as { toString(): string }).toString(), s]));

    return latest
      .filter((l) => studentMap.has(l._id))
      .map((l) => {
        const student = studentMap.get(l._id)!;
        return {
          studentId: l._id,
          studentName: student.name,
          studentEmail: student.email,
          lastMessage: l.lastMessage,
          lastMessageAt: (l.lastMessageAt as Date).toISOString(),
          unreadCount: l.unreadCount,
        };
      });
  } catch (err) {
    console.error('[getAdminConversations] Error:', err);
    return [];
  }
}
