'use server';

import { revalidateTag } from 'next/cache';
import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Review } from '@/models/Review';
import { Enrollment } from '@/models/Enrollment';
import { Course } from '@/models/Course';
import type { Review as ReviewType } from '@/types';

/**
 * يعيد حساب متوسط التقييم وعدد التقييمات لدورة معينة بناءً على
 * التقييمات المعتمدة (approved) فقط، ويحدّث بيانات الدورة نفسها
 * حتى يظهر التقييم في كارت الدورة والشاشة الرئيسية.
 */
async function recalcCourseRating(courseId: string): Promise<void> {
  try {
    const stats = await Review.aggregate([
      { $match: { courseId, approved: true } },
      {
        $group: {
          _id: '$courseId',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    const avgRating = stats[0]?.avgRating ?? 0;
    const count = stats[0]?.count ?? 0;

    await Course.findByIdAndUpdate(courseId, {
      rating: Math.round(avgRating * 10) / 10, // تقريب لأقرب رقم عشري واحد
      reviewCount: count,
    });
    revalidateTag('courses');
  } catch (err) {
    console.error('[recalcCourseRating] Error:', err);
  }
}

function toReviewType(doc: {
  _id: unknown;
  courseId: string;
  userId: string;
  name: string;
  rating: number;
  text: string;
  createdAt: Date;
}): ReviewType {
  return {
    _id: String(doc._id),
    courseId: doc.courseId,
    userId: doc.userId,
    name: doc.name,
    rating: doc.rating,
    text: doc.text,
    createdAt: doc.createdAt,
  };
}

/** Reviews that should actually be shown to visitors on a course page (admin-approved only). */
export async function getApprovedReviewsForCourse(courseId: string): Promise<ReviewType[]> {
  try {
    await connectToDatabase();
    const docs = (await Review.find({ courseId, approved: true })
      .sort({ createdAt: -1 })
      .lean()) as unknown as Parameters<typeof toReviewType>[0][];
    return docs.map(toReviewType);
  } catch (err) {
    console.error('[getApprovedReviewsForCourse] Error:', err);
    return [];
  }
}

/** Reviews the admin has chosen to feature on the homepage. */
export async function getHomepageReviews(): Promise<ReviewType[]> {
  try {
    await connectToDatabase();
    const docs = (await Review.find({ approved: true, showOnHomepage: true })
      .sort({ createdAt: -1 })
      .lean()) as unknown as Parameters<typeof toReviewType>[0][];
    return docs.map(toReviewType);
  } catch (err) {
    console.error('[getHomepageReviews] Error:', err);
    return [];
  }
}

export async function submitReview(
  courseId: string,
  courseSlug: string,
  rating: number,
  text: string
): Promise<{ success: boolean; error?: string; message?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  }
  if (rating < 1 || rating > 5) {
    return { success: false, error: 'التقييم غير صحيح' };
  }
  if (!text.trim()) {
    return { success: false, error: 'يرجى كتابة رأيك في الدورة' };
  }

  try {
    await connectToDatabase();

    // Only students who are actually enrolled in the course can leave a rating
    const enrolled = await Enrollment.findOne({ userId: session.user.id, courseId });
    if (!enrolled) {
      return { success: false, error: 'يجب التسجيل في الدورة أولاً لتتمكن من تقييمها' };
    }

    // منع التقييم المكرر: لو الطالب قيّم الدورة من قبل، نحدّث تقييمه القديم
    // بدل ما ننشئ تقييم جديد (بالإضافة للـ unique index على courseId+userId
    // في الموديل كطبقة حماية إضافية على مستوى قاعدة البيانات).
    const existingReview = await Review.findOne({ courseId, userId: session.user.id });

    await Review.findOneAndUpdate(
      { courseId, userId: session.user.id },
      {
        courseId,
        courseSlug,
        userId: session.user.id,
        name: session.user.name || 'طالب',
        rating,
        text: text.trim(),
      },
      { upsert: true, new: true }
    );

    // تحديث متوسط التقييم وعدد التقييمات في بيانات الدورة نفسها
    await recalcCourseRating(courseId);

    return {
      success: true,
      ...(existingReview ? { message: 'تم تحديث تقييمك السابق بنجاح' } : {}),
    };
  } catch (err: unknown) {
    // في حالة تعارض نادر مع الـ unique index (طلبين في نفس اللحظة)
    if (
      err &&
      typeof err === 'object' &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      return { success: false, error: 'لقد قمت بتقييم هذه الدورة من قبل' };
    }
    console.error('[submitReview] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال التقييم' };
  }
}

// ─── Admin moderation ──────────────────────────────────────────

export interface AdminReview {
  _id: string;
  courseId: string;
  courseSlug: string;
  name: string;
  rating: number;
  text: string;
  approved: boolean;
  showOnHomepage: boolean;
  createdAt: Date;
}

export async function getAllReviewsAdmin(): Promise<AdminReview[]> {
  try {
    await connectToDatabase();
    const docs = (await Review.find({}).sort({ createdAt: -1 }).lean()) as unknown as {
      _id: unknown;
      courseId: string;
      courseSlug: string;
      name: string;
      rating: number;
      text: string;
      approved: boolean;
      showOnHomepage: boolean;
      createdAt: Date;
    }[];
    return docs.map((d) => ({
      _id: String(d._id),
      courseId: d.courseId,
      courseSlug: d.courseSlug,
      name: d.name,
      rating: d.rating,
      text: d.text,
      approved: d.approved,
      showOnHomepage: d.showOnHomepage,
      createdAt: d.createdAt,
    }));
  } catch (err) {
    console.error('[getAllReviewsAdmin] Error:', err);
    return [];
  }
}

export async function setReviewVisibility(
  reviewId: string,
  updates: { approved?: boolean; showOnHomepage?: boolean }
): Promise<{ success: boolean }> {
  try {
    await connectToDatabase();
    const updated = await Review.findByIdAndUpdate(reviewId, updates);
    if (updated) {
      // لو الأدمن وافق أو رفض التقييم، لازم نعيد حساب متوسط تقييم الدورة
      await recalcCourseRating(updated.courseId);
    }
    return { success: true };
  } catch (err) {
    console.error('[setReviewVisibility] Error:', err);
    return { success: false };
  }
}

export async function deleteReviewAdmin(reviewId: string): Promise<{ success: boolean }> {
  try {
    await connectToDatabase();
    const deleted = await Review.findByIdAndDelete(reviewId);
    if (deleted) {
      await recalcCourseRating(deleted.courseId);
    }
    return { success: true };
  } catch (err) {
    console.error('[deleteReviewAdmin] Error:', err);
    return { success: false };
  }
}

/**
 * دالة صيانة: تُعيد حساب التقييم لكل الدورات دفعة واحدة.
 * تفيد لو عندك دورات قديمة تقييمها متجمّد على صفر من قبل هذا الإصلاح.
 * يمكن استدعاؤها مرة واحدة من صفحة أدمن أو سكريبت.
 */
export async function recalcAllCourseRatings(): Promise<{ success: boolean; updated: number }> {
  try {
    await connectToDatabase();
    const courseIds = await Review.distinct('courseId');
    for (const courseId of courseIds) {
      await recalcCourseRating(courseId as string);
    }
    return { success: true, updated: courseIds.length };
  } catch (err) {
    console.error('[recalcAllCourseRatings] Error:', err);
    return { success: false, updated: 0 };
  }
}

// ─── Homepage marquee ──────────────────────────────────────────

export interface MarqueeReviewData {
  _id: string;
  name: string;
  rating: number;
  text: string;
  courseTitle?: string;
}

/**
 * التقييمات المعتمدة على الدورات لعرضها في الشريط المتحرك بالرئيسية.
 * التقييمات التي اختارها المدير للرئيسية تأتي أولاً، ثم الأحدث، مع اسم الدورة.
 */
export async function getMarqueeReviews(limit = 24): Promise<MarqueeReviewData[]> {
  try {
    await connectToDatabase();
    const docs = (await Review.find({ approved: true })
      .sort({ showOnHomepage: -1, createdAt: -1 })
      .limit(limit)
      .lean()) as unknown as {
      _id: unknown;
      courseSlug?: string;
      name: string;
      rating: number;
      text: string;
    }[];

    const slugs = Array.from(new Set(docs.map((d) => d.courseSlug).filter(Boolean))) as string[];
    const titleBySlug = new Map<string, string>();
    if (slugs.length > 0) {
      const courses = (await Course.find({ slug: { $in: slugs } })
        .select('slug title')
        .lean()) as unknown as { slug: string; title: string }[];
      courses.forEach((c) => titleBySlug.set(c.slug, c.title));
    }

    return docs.map((d) => ({
      _id: String(d._id),
      name: d.name,
      rating: d.rating,
      text: d.text,
      courseTitle: d.courseSlug ? titleBySlug.get(d.courseSlug) : undefined,
    }));
  } catch (err) {
    console.error('[getMarqueeReviews] Error:', err);
    return [];
  }
}
