'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { CourseFeedback } from '@/models/CourseFeedback';
import { Review } from '@/models/Review';

/** يعيد تقييم الطالب الحالي لدورة معينة (لو موجود) عشان نعرض الفورم معبّاة بيه للتعديل. */
export async function getMyCourseFeedback(
  courseId: string
): Promise<{ rating: number; comment: string } | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    await connectToDatabase();
    const doc = await CourseFeedback.findOne({ userId: session.user.id, courseId })
      .select('rating comment')
      .lean<{ rating: number; comment: string } | null>();
    if (!doc) return null;
    return { rating: doc.rating, comment: doc.comment };
  } catch (err) {
    console.error('[getMyCourseFeedback] Error:', err);
    return null;
  }
}

/**
 * هل الطالب قيّم الدورة دي قبل كده بأي طريقة — سواء من نافذة التقييم السريع
 * (CourseFeedback) أو من المراجعة الرسمية في صفحة الدورة (Review)؟
 * بتُستخدم عشان مانعرضش نافذة التقييم السريع تاني لو كان قيّم قبل كده أصلاً.
 */
export async function hasRatedCourse(courseId: string): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;

  try {
    await connectToDatabase();
    const [quick, review] = await Promise.all([
      CourseFeedback.exists({ userId: session.user.id, courseId }),
      Review.exists({ userId: session.user.id, courseId }),
    ]);
    return !!quick || !!review;
  } catch (err) {
    console.error('[hasRatedCourse] Error:', err);
    return false;
  }
}

/**
 * إرسال أو تحديث تقييم سريع للدورة كاملة — بتظهر نافذته بعد إنهاء أي درس فيها
 * كطريقة سهلة ومنفصلة عن المراجعات الرسمية. بيتبعت لـ n8n زي تقييمات المنصة
 * العامة بالظبط. تقييم واحد بس لكل طالب لكل دورة (upsert لو قيّم تاني).
 */
export async function submitCourseFeedback(
  courseId: string,
  courseSlug: string,
  courseTitle: string,
  lastLessonId: string,
  lastLessonTitle: string,
  rating: number,
  comment: string
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { success: false, error: 'التقييم غير صحيح' };
  }

  try {
    await connectToDatabase();

    await CourseFeedback.findOneAndUpdate(
      { userId: session.user.id, courseId },
      {
        userId: session.user.id,
        name: session.user.name || 'طالب',
        email: session.user.email || '',
        courseId,
        courseSlug,
        courseTitle,
        lastLessonId,
        lastLessonTitle,
        rating,
        comment: comment.trim(),
        // أي تعديل جديد لازم يوصل لـ n8n تاني حتى لو كان اتبعت قبل كده
        notified: false,
      },
      { upsert: true, new: true }
    );

    return { success: true };
  } catch (err) {
    console.error('[submitCourseFeedback] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال التقييم' };
  }
}
