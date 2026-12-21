'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { LessonComment } from '@/models/LessonComment';
import { Enrollment } from '@/models/Enrollment';
import { StaffCommentSeen } from '@/models/StaffCommentSeen';
import { isCurrentUserStaff } from '@/actions/site-content';
import { revalidatePath } from 'next/cache';

export interface LessonCommentDTO {
  _id: string;
  courseId: string;
  lessonId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  text: string;
  isAdmin: boolean;
  parentId?: string;
  likes: string[];
  pinned: boolean;
  createdAt: Date;
}

function toDTO(doc: {
  _id: unknown;
  courseId: string;
  lessonId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  text: string;
  isAdmin: boolean;
  parentId?: string;
  likes?: string[];
  pinned?: boolean;
  createdAt: Date;
}): LessonCommentDTO {
  return {
    _id: String(doc._id),
    courseId: doc.courseId,
    lessonId: doc.lessonId,
    userId: doc.userId,
    userName: doc.userName,
    userAvatar: doc.userAvatar,
    text: doc.text,
    isAdmin: doc.isAdmin,
    parentId: doc.parentId,
    likes: doc.likes || [],
    pinned: !!doc.pinned,
    createdAt: doc.createdAt,
  };
}

/** يجلب كل تعليقات درس معين، مرتبة من الأقدم للأحدث */
export async function getLessonComments(
  courseId: string,
  lessonId: string
): Promise<LessonCommentDTO[]> {
  try {
    await connectToDatabase();
    const docs = (await LessonComment.find({ courseId, lessonId })
      .sort({ createdAt: 1 })
      .lean()) as unknown as Parameters<typeof toDTO>[0][];
    return docs.map(toDTO);
  } catch (err) {
    console.error('[getLessonComments] Error:', err);
    return [];
  }
}

/** إضافة تعليق جديد على درس. المدير/المشرف يقدر يعلق على أي درس، والطالب لازم يكون مسجّل في الدورة. */
export async function addLessonComment(
  courseId: string,
  courseSlug: string,
  lessonId: string,
  text: string,
  parentId?: string
): Promise<{ success: boolean; error?: string; comment?: LessonCommentDTO }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }
  const trimmed = text.trim();
  if (!trimmed) {
    return { success: false, error: 'اكتب تعليقك أولاً' };
  }

  try {
    await connectToDatabase();

    const admin = await isCurrentUserStaff();
    if (!admin) {
      const enrolled = await Enrollment.findOne({ userId: session.user.id, courseId });
      if (!enrolled) {
        return { success: false, error: 'يجب التسجيل في الدورة أولاً للتعليق على دروسها' };
      }
    }

    const created = await LessonComment.create({
      courseId,
      courseSlug,
      lessonId,
      userId: session.user.id,
      userName: session.user.name || 'طالب',
      userAvatar: session.user.avatar,
      text: trimmed,
      isAdmin: admin,
      parentId: parentId || undefined,
    });

    revalidatePath(`/courses/${courseSlug}/watch`);

    return { success: true, comment: toDTO(created.toObject()) };
  } catch (err) {
    console.error('[addLessonComment] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال التعليق' };
  }
}

/** حذف تعليق: صاحب التعليق نفسه أو المدير/المشرف فقط */
export async function deleteLessonComment(
  commentId: string,
  courseSlug: string
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }

  try {
    await connectToDatabase();
    const comment = await LessonComment.findById(commentId);
    if (!comment) {
      return { success: false, error: 'التعليق غير موجود' };
    }

    const admin = await isCurrentUserStaff();
    if (!admin && comment.userId !== session.user.id) {
      return { success: false, error: 'غير مصرح لك بحذف هذا التعليق' };
    }

    // نحذف التعليق وأي ردود عليه
    await LessonComment.deleteMany({ $or: [{ _id: commentId }, { parentId: commentId }] });

    revalidatePath(`/courses/${courseSlug}/watch`);
    return { success: true };
  } catch (err) {
    console.error('[deleteLessonComment] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف التعليق' };
  }
}

/** إعجاب/إلغاء إعجاب بتعليق — لأي مستخدم مسجّل دخول (طالب أو مدير أو مشرف) */
export async function toggleCommentLike(
  commentId: string,
  courseSlug: string
): Promise<{ success: boolean; liked?: boolean; likesCount?: number; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }

  try {
    await connectToDatabase();
    const comment = await LessonComment.findById(commentId);
    if (!comment) {
      return { success: false, error: 'التعليق غير موجود' };
    }

    const userId = session.user.id;
    const alreadyLiked = (comment.likes || []).includes(userId);

    if (alreadyLiked) {
      comment.likes = (comment.likes || []).filter((id: string) => id !== userId);
    } else {
      comment.likes = [...(comment.likes || []), userId];
    }
    await comment.save();

    revalidatePath(`/courses/${courseSlug}/watch`);
    return { success: true, liked: !alreadyLiked, likesCount: comment.likes.length };
  } catch (err) {
    console.error('[toggleCommentLike] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تسجيل الإعجاب' };
  }
}

/** تثبيت/إلغاء تثبيت سؤال مفيد — للمدير/المشرف فقط، وللأسئلة الرئيسية فقط (ليس الردود) */
export async function togglePinComment(
  commentId: string,
  courseSlug: string
): Promise<{ success: boolean; pinned?: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }
  const staff = await isCurrentUserStaff();
  if (!staff) {
    return { success: false, error: 'التثبيت متاح للمدرب فقط' };
  }

  try {
    await connectToDatabase();
    const comment = await LessonComment.findById(commentId);
    if (!comment) return { success: false, error: 'السؤال غير موجود' };
    if (comment.parentId) return { success: false, error: 'يمكن تثبيت الأسئلة فقط وليس الردود' };

    comment.pinned = !comment.pinned;
    comment.pinnedAt = comment.pinned ? new Date() : undefined;
    await comment.save();

    revalidatePath(`/courses/${courseSlug}/watch`);
    return { success: true, pinned: comment.pinned };
  } catch (err) {
    console.error('[togglePinComment] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء التثبيت' };
  }
}

export interface StaffCommentNotificationDTO {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  createdAt: string;
  /** false = لسه ماتشافتش (نقطة خضراء) — true = تم الاطلاع عليها بالفعل */
  read: boolean;
}

/** أقصى عدد إشعارات تعليقات يتم عرضها — القديمة والجديدة كلها تفضل موجودة */
const COMMENT_NOTIFICATIONS_HISTORY_LIMIT = 30;

/**
 * إشعارات التعليقات لطاقم الإشراف (المدير الرئيسي/المدراء/المشرفين).
 * بتعرض آخر التعليقات كلها (قديمة وجديدة) وتستثني تعليقات هذا الحساب نفسه؛
 * العدّاد والنقطة الخضراء بيتحسبوا بناءً على آخر مرة راجع فيها هذا الحساب
 * التعليقات، لكن التعليقات القديمة اللي اتشافت قبل كده تفضل ظاهرة في القائمة.
 */
export async function getStaffCommentNotifications(): Promise<{
  count: number;
  items: StaffCommentNotificationDTO[];
}> {
  const session = await auth();
  if (!session?.user?.id) return { count: 0, items: [] };

  const isStaff = await isCurrentUserStaff();
  if (!isStaff) return { count: 0, items: [] };

  try {
    await connectToDatabase();
    const seen = await StaffCommentSeen.findOne({ userId: session.user.id }).lean<{ lastSeenAt?: Date } | null>();
    const since = seen?.lastSeenAt || new Date(0);

    const comments = await LessonComment.find({
      userId: { $ne: session.user.id },
    })
      .sort({ createdAt: -1 })
      .limit(COMMENT_NOTIFICATIONS_HISTORY_LIMIT)
      .lean<{ _id: unknown; courseSlug: string; lessonId: string; userName: string; text: string; createdAt: Date }[]>();

    const unreadCount = comments.filter((c) => c.createdAt > since).length;

    return {
      count: unreadCount,
      items: comments.map((c) => ({
        id: String(c._id),
        title: `تعليق من ${c.userName}`,
        subtitle: c.text.slice(0, 60),
        href: `/courses/${c.courseSlug}/watch?lesson=${c.lessonId}`,
        createdAt: (c.createdAt as Date).toISOString(),
        read: c.createdAt <= since,
      })),
    };
  } catch (err) {
    console.error('[getStaffCommentNotifications] Error:', err);
    return { count: 0, items: [] };
  }
}

/** تسجيل أن طاقم الإشراف راجع التعليقات الآن — يصفّر عداد الإشعارات */
export async function markCommentsSeen(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;

  const isStaff = await isCurrentUserStaff();
  if (!isStaff) return;

  try {
    await connectToDatabase();
    await StaffCommentSeen.findOneAndUpdate(
      { userId: session.user.id },
      { $set: { lastSeenAt: new Date() } },
      { upsert: true }
    );
  } catch (err) {
    console.error('[markCommentsSeen] Error:', err);
  }
}

export interface PendingQuestionDTO {
  id: string;
  courseId: string;
  courseSlug: string;
  lessonId: string;
  userName: string;
  text: string;
  createdAt: string;
}

/** أسئلة الطلاب التي لم يرد عليها أحد من طاقم الإشراف. null = غير مصرح أو حدث خطأ */
export async function getPendingQuestions(): Promise<PendingQuestionDTO[] | null> {
  try {
    if (!(await isCurrentUserStaff())) return null;
    await connectToDatabase();
    const answered = await LessonComment.distinct('parentId', { isAdmin: true, parentId: { $ne: null } });
    const docs = await LessonComment.find({ _id: { $nin: answered }, parentId: null, isAdmin: { $ne: true } })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean<(Omit<PendingQuestionDTO, 'id' | 'createdAt'> & { _id: unknown; createdAt: Date })[]>();
    return docs.map((d) => ({
      id: String(d._id),
      courseId: String(d.courseId),
      courseSlug: d.courseSlug,
      lessonId: String(d.lessonId),
      userName: d.userName,
      text: d.text,
      createdAt: new Date(d.createdAt).toISOString(),
    }));
  } catch (err) {
    console.error('[getPendingQuestions] Error:', err);
    return null;
  }
}
