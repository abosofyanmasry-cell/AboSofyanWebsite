'use server';

import { revalidateTag } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { Course, ICourse } from '@/models/Course';
import { Enrollment } from '@/models/Enrollment';
import { Progress } from '@/models/Progress';
import { InvitationCode } from '@/models/InvitationCode';
import type { Course as CourseType } from '@/types';

function toCourseType(doc: ICourse): CourseType {
  return {
    _id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    description: doc.description,
    type: doc.type,
    price: doc.price,
    originalPrice: doc.originalPrice,
    priceUSD: doc.priceUSD,
    originalPriceUSD: doc.originalPriceUSD,
    thumbnail: doc.thumbnail,
    promoVideoUrl: doc.promoVideoUrl,
    categories: doc.categories,
    instructor: doc.instructor,
    curriculum: doc.curriculum.map((s) => ({
      _id: s._id,
      title: s.title,
      order: s.order,
      lessons: s.lessons.map((l) => ({
        _id: l._id,
        title: l.title,
        duration: l.duration,
        isPreview: l.isPreview,
        order: l.order,
        videoUrl: l.videoUrl,
        resources: l.resources,
        description: l.description || '',
        chapters: (l.chapters || []).map((c) => ({ title: c.title, time: c.time })),
      })),
    })),
    rating: doc.rating,
    reviewCount: doc.reviewCount,
    studentCount: doc.studentCount,
    duration: doc.duration,
    badge: doc.badge,
    learnings: doc.learnings,
    prerequisites: doc.prerequisites,
    targetAudience: doc.targetAudience,
    showReviews: doc.showReviews,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export interface CourseFilters {
  type?: 'course' | 'bundle' | 'all';
  categories?: string[];
  sort?: 'newest' | 'oldest' | 'title-asc' | 'title-desc';
}

export async function getCoursesFromDB(filters: CourseFilters = {}): Promise<CourseType[]> {
  try {
    await connectToDatabase();

    const query: Record<string, unknown> = {};

    if (filters.type && filters.type !== 'all') {
      query.type = filters.type;
    }

    if (filters.categories && filters.categories.length > 0) {
      query.categories = { $in: filters.categories };
    }

    let sortQuery: Record<string, 1 | -1> = { createdAt: -1 };
    if (filters.sort) {
      switch (filters.sort) {
        case 'newest':
          sortQuery = { createdAt: -1 };
          break;
        case 'oldest':
          sortQuery = { createdAt: 1 };
          break;
        case 'title-asc':
          sortQuery = { title: 1 };
          break;
        case 'title-desc':
          sortQuery = { title: -1 };
          break;
      }
    }

    const docs = await Course.find(query).sort(sortQuery).lean();
    if (!docs || docs.length === 0) return [];
    return docs.map((d) => toCourseType(d as unknown as ICourse));
  } catch {
    return [];
  }
}

export async function getCourseBySlugFromDB(slug: string): Promise<CourseType | null> {
  try {
    await connectToDatabase();
    const doc = await Course.findOne({ slug }).lean();
    if (!doc) return null;
    return toCourseType(doc as unknown as ICourse);
  } catch {
    return null;
  }
}

export type CreateCourseInput = {
  title: string;
  slug: string;
  description: string;
  type: 'course' | 'bundle';
  price: number;
  originalPrice?: number;
  priceUSD?: number;
  originalPriceUSD?: number;
  thumbnail?: string;
  promoVideoUrl?: string;
  categories?: string[];
  instructor?: { name: string; title?: string; avatar?: string };
  curriculum?: {
    _id: string;
    title: string;
    order: number;
    lessons: {
      _id: string;
      title: string;
      duration: string;
      isPreview: boolean;
      order: number;
      videoUrl?: string;
      resources?: { title: string; url: string }[];
      description?: string;
      chapters?: { title: string; time: number }[];
    }[];
  }[];
  duration?: string;
  badge?: 'new' | 'popular' | 'trending' | 'sale';
  learnings?: string[];
  prerequisites?: string[];
  targetAudience?: string[];
  showReviews?: boolean;
};

export async function createCourse(data: CreateCourseInput) {
  try {
    await connectToDatabase();

    const existing = await Course.findOne({ slug: data.slug });
    if (existing) {
      return { success: false, error: 'الدورة بنفس الرابط موجودة بالفعل' };
    }

    const doc = await Course.create({
      ...data,
      thumbnail: data.thumbnail || '',
      categories: data.categories || [],
      instructor: data.instructor || { name: 'أبو سفيان' },
      curriculum: data.curriculum || [],
      duration: data.duration || '',
      learnings: data.learnings || [],
      prerequisites: data.prerequisites || [],
      targetAudience: data.targetAudience || [],
      showReviews: data.showReviews ?? true,
      rating: 0,
      reviewCount: 0,
      studentCount: 0,
    });

    revalidateTag('courses');
    return { success: true, course: toCourseType(doc.toObject() as unknown as ICourse) };
  } catch (err) {
    console.error('[createCourse] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إنشاء الدورة' };
  }
}

export async function updateCourse(id: string, data: Partial<CreateCourseInput>) {
  try {
    await connectToDatabase();

    const existing = await Course.findById(id);
    if (!existing) {
      return { success: false, error: 'الدورة غير موجودة' };
    }

    if (data.slug && data.slug !== existing.slug) {
      const slugExists = await Course.findOne({ slug: data.slug, _id: { $ne: id } });
      if (slugExists) {
        return { success: false, error: 'الدورة بنفس الرابط موجودة بالفعل' };
      }
    }

    const updated = await Course.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    if (!updated) {
      return { success: false, error: 'فشل تحديث الدورة' };
    }

    revalidateTag('courses');
    return { success: true, course: toCourseType(updated as unknown as ICourse) };
  } catch (err) {
    console.error('[updateCourse] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث الدورة' };
  }
}

export async function deleteCourse(id: string) {
  try {
    await connectToDatabase();

    const existing = await Course.findById(id);
    if (!existing) {
      return { success: false, error: 'الدورة غير موجودة' };
    }

    await Course.findByIdAndDelete(id);

    // نمسح أي تسجيل أو تقدّم مرتبط بالدورة المحذوفة، ونلغي أكواد الدعوة
    // اللي لسه ماتفعّلتش عشان محدش يقدر "يضيف" الدورة دي لطالب بعد حذفها
    await Promise.all([
      Enrollment.deleteMany({ courseId: id }),
      Progress.deleteMany({ courseId: id }),
      InvitationCode.deleteMany({ courseId: id, isUsed: false }),
    ]);

    revalidateTag('courses');
    return { success: true };
  } catch (err) {
    console.error('[deleteCourse] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الدورة' };
  }
}
