'use server';

// ============================================================
// my-courses — ملخّص دورات الطالب (للوحة التحكم: دوراتي + شهاداتي)
// طلب واحد بدل N طلبات من المتصفح: التسجيلات + التقدّم + بيانات الدورة.
// ============================================================

import { getUserEnrollments } from '@/actions/invitation';
import { getMyProgress } from '@/actions/progress';
import { getCourseBySlug } from '@/lib/mock-data';
import { computeResume } from '@/lib/resume';

export type MyCourseStatus = 'todo' | 'learning' | 'done';

export interface MyCourseRow {
  courseId: string;
  slug: string;
  title: string;
  thumbnail: string;
  instructorName: string;
  totalLessons: number;
  watchedCount: number;
  percent: number;
  status: MyCourseStatus;
  /** ISO string — تاريخ إتمام الدورة (تاريخ الشهادة) */
  completedAt?: string;
  certificateCode?: string;
  /** الدرس اللي يكمل منه الطالب */
  resumeLessonId?: string;
  resumeLessonTitle?: string;
  /** ترتيب الدرس داخل الدورة (يبدأ من 1) */
  resumeLessonNumber?: number;
  /** الثانية التي يستأنف منها الفيديو (0 = من البداية) */
  resumeSeconds: number;
  /** ISO — آخر مشاهدة (لاختيار «أكمل المشاهدة» الأحدث) */
  lastWatchedAt?: string;
  /** ISO string — وقت الاشتراك (للترتيب) */
  grantedAt: string;
}

export async function getMyCoursesOverview(): Promise<MyCourseRow[]> {
  const enrollments = await getUserEnrollments();
  if (enrollments.length === 0) return [];

  const rows = await Promise.all(
    enrollments.map(async (e): Promise<MyCourseRow | null> => {
      const [progress, course] = await Promise.all([
        getMyProgress(e.courseId),
        getCourseBySlug(e.courseSlug),
      ]);

      const lessons = (course?.curriculum ?? []).flatMap((s) => s.lessons);
      const info = computeResume(lessons, progress.watchedLessonIds, progress.lastLessonId, progress.positions);
      const { totalLessons: total, watchedCount, percent, done } = info;

      return {
        courseId: e.courseId,
        slug: e.courseSlug,
        title: course?.title || e.courseTitle,
        thumbnail: course?.thumbnail || '',
        instructorName: course?.instructor?.name || '',
        totalLessons: total,
        watchedCount,
        percent,
        status: done ? 'done' : watchedCount > 0 || info.seconds > 0 ? 'learning' : 'todo',
        completedAt: progress.completedAt ? new Date(progress.completedAt).toISOString() : undefined,
        certificateCode: progress.certificateCode,
        resumeLessonId: info.lessonId,
        resumeLessonTitle: info.lessonTitle,
        resumeLessonNumber: info.lessonNumber,
        resumeSeconds: info.seconds,
        lastWatchedAt: progress.lastWatchedAt,
        grantedAt: new Date(e.grantedAt).toISOString(),
      };
    })
  );

  return rows.filter((r): r is MyCourseRow => r !== null);
}
