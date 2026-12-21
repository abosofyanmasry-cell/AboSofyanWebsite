'use server';

import { connectToDatabase } from '@/lib/mongodb';
import { Course } from '@/models/Course';
import { Enrollment } from '@/models/Enrollment';
import { Progress } from '@/models/Progress';
import { Review } from '@/models/Review';
import { User, IUser } from '@/models/User';
import { ensureCertificateCode } from '@/lib/certificate-code';

export interface CourseOverview {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  enrolledCount: number;
  completedCount: number;
}

export interface CourseStudentRow {
  userId: string;
  name: string;
  email: string;
  phone?: string;
  grantedAt: Date;
  watchedLessons: number;
  totalLessons: number;
  percent: number;
  completed: boolean;
  completedAt?: Date;
  certificateCode?: string;
  /** هل قام هذا الطالب بتقييم هذه الدورة؟ */
  hasReviewed: boolean;
}

/** One row per course: how many students are enrolled and how many finished every lesson — for the admin "Students & Courses" overview. */
export async function getCoursesOverview(): Promise<CourseOverview[]> {
  try {
    await connectToDatabase();

    const courses = (await Course.find({}).select('title slug curriculum').lean()) as unknown as {
      _id: unknown;
      title: string;
      slug: string;
      curriculum?: { lessons?: unknown[] }[];
    }[];

    if (courses.length === 0) return [];

    const courseIds = courses.map((c) => String(c._id));

    const [enrollments, progressDocs] = await Promise.all([
      Enrollment.find({ courseId: { $in: courseIds } }).select('courseId userId').lean() as unknown as Promise<
        { courseId: string; userId: string }[]
      >,
      Progress.find({ courseId: { $in: courseIds } })
        .select('courseId watchedLessonIds')
        .lean() as unknown as Promise<{ courseId: string; watchedLessonIds?: string[] }[]>,
    ]);

    const enrolledUserIds = Array.from(new Set(enrollments.map((e) => e.userId)));
    const existingUsers = await User.find({ _id: { $in: enrolledUserIds } }).select('_id').lean();
    const existingUserIds = new Set(existingUsers.map((u) => String(u._id)));

    const enrolledCountByCourse = new Map<string, number>();
    for (const e of enrollments) {
      if (!existingUserIds.has(e.userId)) continue; // نتجاهل تسجيلات مستخدمين محذوفين
      enrolledCountByCourse.set(e.courseId, (enrolledCountByCourse.get(e.courseId) || 0) + 1);
    }

    const totalLessonsByCourse = new Map<string, number>();
    for (const c of courses) {
      const total = (c.curriculum || []).reduce(
        (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
        0
      );
      totalLessonsByCourse.set(String(c._id), total);
    }

    const completedCountByCourse = new Map<string, number>();
    for (const p of progressDocs) {
      const total = totalLessonsByCourse.get(p.courseId) || 0;
      const watched = p.watchedLessonIds?.length || 0;
      if (total > 0 && watched >= total) {
        completedCountByCourse.set(p.courseId, (completedCountByCourse.get(p.courseId) || 0) + 1);
      }
    }

    return courses.map((c) => {
      const id = String(c._id);
      return {
        courseId: id,
        courseSlug: c.slug,
        courseTitle: c.title,
        enrolledCount: enrolledCountByCourse.get(id) || 0,
        completedCount: completedCountByCourse.get(id) || 0,
      };
    });
  } catch (err) {
    console.error('[getCoursesOverview] Error:', err);
    return [];
  }
}

/** All students enrolled in one course, with their watch progress and completion status — for the admin "Students & Courses" detail view. */
export async function getCourseStudents(courseId: string): Promise<CourseStudentRow[]> {
  try {
    await connectToDatabase();

    const [enrollments, course] = await Promise.all([
      Enrollment.find({ courseId }).sort({ grantedAt: -1 }).lean() as unknown as Promise<
        { userId: string; grantedAt: Date }[]
      >,
      Course.findById(courseId).select('curriculum').lean() as unknown as Promise<{
        curriculum?: { lessons?: unknown[] }[];
      } | null>,
    ]);

    if (enrollments.length === 0) return [];

    const totalLessons = (course?.curriculum || []).reduce(
      (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
      0
    );

    const userIds = enrollments.map((e) => e.userId);

    const [users, progressDocs, reviewedUserDocs] = await Promise.all([
      User.find({ _id: { $in: userIds } })
        .select('name email phone')
        .lean() as unknown as Promise<IUser[]>,
      Progress.find({ userId: { $in: userIds }, courseId })
        .select('userId watchedLessonIds completedAt certificateCode')
        .lean() as unknown as Promise<
        { userId: string; watchedLessonIds?: string[]; completedAt?: Date; certificateCode?: string }[]
      >,
      Review.find({ userId: { $in: userIds }, courseId }).select('userId').lean() as unknown as Promise<
        { userId: string }[]
      >,
    ]);

    const reviewedUserIds = new Set(reviewedUserDocs.map((r) => r.userId));

    const userById = new Map<string, IUser>();
    for (const u of users) {
      userById.set((u._id as unknown as { toString(): string }).toString(), u);
    }
    const progressByUser = new Map<
      string,
      { watchedLessonIds?: string[]; completedAt?: Date; certificateCode?: string }
    >();
    for (const p of progressDocs) {
      progressByUser.set(p.userId, p);
    }

    // الطلاب الذين أنهوا الدورة بدون مفتاح شهادة → ننشئ لهم المفتاح الآن (مرة واحدة)
    await Promise.all(
      enrollments.map(async (e) => {
        const p = progressByUser.get(e.userId);
        if (!p || p.certificateCode) return;
        if (!(totalLessons > 0 && (p.watchedLessonIds?.length || 0) >= totalLessons)) return;
        const ensured = await ensureCertificateCode(e.userId, courseId);
        p.certificateCode = ensured.certificateCode ?? p.certificateCode;
        p.completedAt = ensured.completedAt ?? p.completedAt;
      })
    );

    return enrollments
      .filter((e) => userById.has(e.userId))
      .map((e) => {
        const user = userById.get(e.userId)!;
        const progress = progressByUser.get(e.userId);
        const watched = progress?.watchedLessonIds?.length || 0;
        const completed = totalLessons > 0 && watched >= totalLessons;
        return {
          userId: e.userId,
          name: user.name,
          email: user.email,
          phone: user.phone,
          grantedAt: e.grantedAt,
          watchedLessons: watched,
          totalLessons,
          percent: totalLessons > 0 ? Math.round((watched / totalLessons) * 100) : 0,
          completed,
          completedAt: progress?.completedAt,
          certificateCode: progress?.certificateCode,
          hasReviewed: reviewedUserIds.has(e.userId),
        };
      })
      .sort((a, b) => Number(b.completed) - Number(a.completed) || b.percent - a.percent);
  } catch (err) {
    console.error('[getCourseStudents] Error:', err);
    return [];
  }
}
