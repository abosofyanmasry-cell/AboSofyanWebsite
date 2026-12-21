'use server';

import crypto from 'crypto';
import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Progress } from '@/models/Progress';
import { Course } from '@/models/Course';
import { Enrollment } from '@/models/Enrollment';
import { ActivityLog } from '@/models/ActivityLog';
import { logDailyActivity } from '@/lib/activity-log';
import { ensureCertificateCode } from '@/lib/certificate-code';
import { isCurrentUserStaff } from '@/actions/site-content';
import { positionKey } from '@/lib/learning-utils';
import { computeStreak, toDateKey } from '@/lib/gamification';
import { computeResume, type ResumeInfo } from '@/lib/resume';

export interface ProgressData {
  watchedLessonIds: string[];
  lastLessonId?: string;
  /** Date the student first watched every lesson in the course — used as the certificate date */
  completedAt?: Date;
  /** Unique verification code printed on the certificate, generated once alongside completedAt */
  certificateCode?: string;
  /** موضع التوقف المحفوظ لكل درس (المفتاح = معرّف الدرس بعد التنظيف) */
  positions?: Record<string, { seconds: number; duration: number }>;
  /** ISO — آخر مرة شاهد فيها الطالب فيديو في هذه الدورة */
  lastWatchedAt?: string;
}

/** Generates a short, human-friendly, unique certificate verification code, e.g. "CERT-7K2F9QRT" */
function generateCertificateCode(): string {
  const random = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `CERT-${random}`;
}

/** Returns the current student's watch progress for a course, or an empty state if none yet. */
export async function getMyProgress(courseId: string): Promise<ProgressData> {
  const session = await auth();
  if (!session?.user?.id) return { watchedLessonIds: [] };

  try {
    await connectToDatabase();
    const doc = (await Progress.findOne({ userId: session.user.id, courseId }).lean()) as {
      watchedLessonIds?: string[];
      lastLessonId?: string;
      completedAt?: Date;
      certificateCode?: string;
      positions?: Record<string, { seconds?: number; duration?: number }>;
      lastWatchedAt?: Date;
      updatedAt?: Date;
    } | null;
    if (!doc) return { watchedLessonIds: [] };

    let { completedAt, certificateCode } = doc;

    // طالب أنهى كل الدروس لكن ليس لديه مفتاح شهادة (أنهى الدورة قبل نظام المفاتيح
    // مثلاً) → نُنشئ المفتاح الآن مرة واحدة ويبقى ثابتاً بعد ذلك.
    if (!certificateCode) {
      const course = (await Course.findById(courseId).select('curriculum').lean()) as {
        curriculum?: { lessons?: unknown[] }[];
      } | null;
      const totalLessons = (course?.curriculum || []).reduce(
        (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
        0
      );
      if (totalLessons > 0 && (doc.watchedLessonIds?.length || 0) >= totalLessons) {
        const ensured = await ensureCertificateCode(session.user.id, courseId);
        certificateCode = ensured.certificateCode ?? certificateCode;
        completedAt = ensured.completedAt ?? completedAt;
      }
    }

    const positions: Record<string, { seconds: number; duration: number }> = {};
    for (const [key, v] of Object.entries(doc.positions || {})) {
      if (v && typeof v.seconds === 'number') {
        positions[key] = { seconds: v.seconds, duration: typeof v.duration === 'number' ? v.duration : 0 };
      }
    }

    return {
      watchedLessonIds: doc.watchedLessonIds || [],
      lastLessonId: doc.lastLessonId,
      completedAt,
      certificateCode,
      positions,
      lastWatchedAt: (doc.lastWatchedAt || doc.updatedAt)?.toISOString?.(),
    };
  } catch (err) {
    console.error('[getMyProgress] Error:', err);
    return { watchedLessonIds: [] };
  }
}

/** Marks a lesson as watched for the current student (used when they press "التالي" or finish a video). */
export async function markLessonWatched(
  courseId: string,
  courseSlug: string,
  lessonId: string
): Promise<{ success: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false };

  try {
    await connectToDatabase();
    const updated = (await Progress.findOneAndUpdate(
      { userId: session.user.id, courseId },
      {
        $addToSet: { watchedLessonIds: lessonId },
        $set: { lastLessonId: lessonId, courseSlug },
      },
      { upsert: true, new: true }
    ).lean()) as { watchedLessonIds?: string[]; completedAt?: Date } | null;

    // نسجّل نشاط اليوم لحساب الانتظام (streak) في نظام النقاط — لا يوقف العملية لو فشل
    logDailyActivity(session.user.id).catch(() => {});

    // The first time the student finishes every lesson, stamp the completion
    // date once so it never shifts again (this is what the certificate shows).
    if (updated && !updated.completedAt) {
      const course = (await Course.findById(courseId).select('curriculum').lean()) as {
        curriculum?: { lessons?: unknown[] }[];
      } | null;
      const totalLessons = (course?.curriculum || []).reduce(
        (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
        0
      );
      const watchedCount = updated.watchedLessonIds?.length || 0;
      if (totalLessons > 0 && watchedCount >= totalLessons) {
        // Retry a few times on the extremely unlikely chance of a code collision
        // (unique index on certificateCode) before giving up.
        for (let attempt = 0; attempt < 5; attempt++) {
          try {
            const res = await Progress.updateOne(
              { userId: session.user.id, courseId, completedAt: { $exists: false } },
              { $set: { completedAt: new Date(), certificateCode: generateCertificateCode() } }
            );
            if (res.matchedCount === 0) break; // already completed by a concurrent request
            break;
          } catch (e) {
            const isDuplicateKey = (e as { code?: number })?.code === 11000;
            if (!isDuplicateKey) throw e;
            // duplicate certificateCode collision — loop and try a new one
          }
        }
      }
    }

    return { success: true };
  } catch (err) {
    console.error('[markLessonWatched] Error:', err);
    return { success: false };
  }
}

// ============================================================
// استكمال المشاهدة — حفظ موضع التوقف + ملخّص «أكمل من حيث توقفت»
// ============================================================

/**
 * يحفظ الثانية التي توقف عندها الطالب في فيديو درس معيّن.
 * يُستدعى من المتصفح كل ~15 ثانية أثناء التشغيل وعند الإيقاف/المغادرة.
 * `countActivity` = يُرسل مرة واحدة بعد دقيقة مشاهدة فعلية ليُحتسب اليوم في «سلسلة الأيام».
 */
export async function saveLessonPosition(
  courseId: string,
  courseSlug: string,
  lessonId: string,
  seconds: number,
  duration: number,
  countActivity = false
): Promise<{ success: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false };
  if (!courseId || !lessonId || !courseSlug) return { success: false };

  const sec = Math.floor(Number(seconds));
  const dur = Math.floor(Number(duration));
  if (!Number.isFinite(sec) || sec < 0 || sec > 60 * 60 * 24) return { success: false };
  const safeDuration = Number.isFinite(dur) && dur > 0 && dur <= 60 * 60 * 24 ? dur : 0;

  try {
    await connectToDatabase();
    const userId = session.user.id;

    // الطالب المسجّل فقط (أو المدير/المشرف) يُحفظ له موضع
    const enrolled = await Enrollment.exists({ userId, courseId });
    if (!enrolled && !(await isCurrentUserStaff())) return { success: false };

    const now = new Date();
    await Progress.updateOne(
      { userId, courseId },
      {
        $set: {
          [`positions.${positionKey(lessonId)}`]: { seconds: sec, duration: safeDuration, updatedAt: now },
          lastLessonId: lessonId,
          lastWatchedAt: now,
          courseSlug,
        },
      },
      { upsert: true }
    );

    if (countActivity) logDailyActivity(userId).catch(() => {});
    return { success: true };
  } catch (err) {
    console.error('[saveLessonPosition] Error:', err);
    return { success: false };
  }
}

export interface MyResumeEntry extends ResumeInfo {
  courseId: string;
  slug: string;
}

/**
 * خريطة «أكمل المشاهدة» لكل دورات الطالب (بالـ slug) في طلب واحد —
 * تُستخدم في بطاقات الدورات بالكتالوج والصفحة الرئيسية.
 */
export async function getMyResumeMap(): Promise<Record<string, MyResumeEntry>> {
  const session = await auth();
  if (!session?.user?.id) return {};

  try {
    await connectToDatabase();
    const userId = session.user.id;

    const enrollments = (await Enrollment.find({ userId })
      .select('courseId courseSlug')
      .lean()) as unknown as { courseId: string; courseSlug: string }[];
    if (enrollments.length === 0) return {};

    const courseIds = enrollments.map((e) => e.courseId);
    const [courses, progresses] = await Promise.all([
      Course.find({ _id: { $in: courseIds } })
        .select('slug curriculum.lessons._id curriculum.lessons.title curriculum.order')
        .lean() as unknown as Promise<
        { _id: unknown; slug: string; curriculum?: { order?: number; lessons?: { _id: string; title: string }[] }[] }[]
      >,
      Progress.find({ userId, courseId: { $in: courseIds } })
        .select('courseId watchedLessonIds lastLessonId positions')
        .lean() as unknown as Promise<
        {
          courseId: string;
          watchedLessonIds?: string[];
          lastLessonId?: string;
          positions?: Record<string, { seconds: number; duration: number }>;
        }[]
      >,
    ]);

    const progressByCourse = new Map(progresses.map((p) => [p.courseId, p]));
    const map: Record<string, MyResumeEntry> = {};

    for (const c of courses) {
      const courseId = String(c._id);
      const lessons = [...(c.curriculum || [])]
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .flatMap((s) => s.lessons || []);
      const p = progressByCourse.get(courseId);
      const info = computeResume(lessons, p?.watchedLessonIds || [], p?.lastLessonId, p?.positions);
      map[c.slug] = { ...info, courseId, slug: c.slug };
    }
    return map;
  } catch (err) {
    console.error('[getMyResumeMap] Error:', err);
    return {};
  }
}

export interface LearningStreakData {
  currentStreak: number;
  longestStreak: number;
  /** هل تعلّم الطالب اليوم؟ (لو لا، السلسلة ما زالت حيّة حتى نهاية الغد) */
  activeToday: boolean;
  /** أيام نشاط آخر 14 يومًا بصيغة YYYY-MM-DD */
  recentDays: string[];
  /** تاريخ اليوم على الخادم بنفس صيغة recentDays */
  today: string;
}

/** سلسلة أيام التعلّم المتتالية للطالب الحالي (🔥) */
export async function getMyLearningStreak(): Promise<LearningStreakData> {
  const empty: LearningStreakData = {
    currentStreak: 0,
    longestStreak: 0,
    activeToday: false,
    recentDays: [],
    today: toDateKey(new Date()),
  };
  const session = await auth();
  if (!session?.user?.id) return empty;

  try {
    await connectToDatabase();
    const logs = (await ActivityLog.find({ userId: session.user.id })
      .select('date')
      .lean()) as unknown as { date: string }[];
    const dates = logs.map((l) => l.date);
    const { currentStreak, longestStreak } = computeStreak(dates);

    const today = toDateKey(new Date());
    const cutoff = toDateKey(new Date(Date.now() - 13 * 24 * 60 * 60 * 1000));
    return {
      currentStreak,
      longestStreak,
      activeToday: dates.includes(today),
      recentDays: dates.filter((d) => d >= cutoff).sort(),
      today,
    };
  } catch (err) {
    console.error('[getMyLearningStreak] Error:', err);
    return empty;
  }
}
