'use server';

import crypto from 'crypto';
import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { User, IUser } from '@/models/User';
import { Progress } from '@/models/Progress';
import { QuizResult } from '@/models/QuizResult';
import { ActivityLog } from '@/models/ActivityLog';
import { Course } from '@/models/Course';
import { computeStudentPoints } from '@/lib/gamification';
import { getLevel } from '@/lib/gamification';

export interface SkillRecordCourseEntry {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  percent: number;
  completed: boolean;
  completedAt?: Date;
}

export interface SkillRecordData {
  code: string;
  name: string;
  avatar?: string;
  points: number;
  level: string;
  nextLevel?: string;
  pointsToNext?: number;
  coursesCompleted: number;
  lessonsWatched: number;
  quizzesTaken: number;
  quizAverage: number;
  currentStreak: number;
  longestStreak: number;
  courses: SkillRecordCourseEntry[];
  memberSince: Date;
}

function generateSkillRecordCode(): string {
  return `SKILL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

/** يبني لقطة السجل الحي لمستخدم من بياناته الفعلية — تُستدعى في كل مرة يُفتح فيها الرابط فتعكس آخر إنجاز دائمًا */
async function buildSkillRecord(user: IUser & { _id: { toString(): string } }): Promise<SkillRecordData> {
  const userId = user._id.toString();

  const [progressDocs, quizResults, courses, activityLogs] = await Promise.all([
    Progress.find({ userId })
      .select('courseId courseSlug watchedLessonIds completedAt')
      .lean() as unknown as Promise<
      { courseId: string; courseSlug: string; watchedLessonIds?: string[]; completedAt?: Date }[]
    >,
    QuizResult.find({ userId }).select('courseId percentage').lean() as unknown as Promise<
      { courseId: string; percentage: number }[]
    >,
    Course.find({}).select('title slug curriculum').lean() as unknown as Promise<
      { _id: unknown; title: string; slug: string; curriculum?: { lessons?: unknown[] }[] }[]
    >,
    ActivityLog.find({ userId }).select('date').lean() as unknown as Promise<{ date: string }[]>,
  ]);

  const courseById = new Map(courses.map((c) => [String(c._id), c]));

  // نستبعد أي بيانات تقدّم أو اختبار لدورة اتحذفت، عشان سجل المهارات الحي
  // ونقاطه ميعرضوش دورة أو نقاط من دورة لم تعد موجودة
  const validProgressDocs = progressDocs.filter((p) => courseById.has(p.courseId));
  const validQuizResults = quizResults.filter((q) => courseById.has(q.courseId));

  const courseEntries: SkillRecordCourseEntry[] = validProgressDocs
    .map((p) => {
      const course = courseById.get(p.courseId);
      const totalLessons = (course?.curriculum || []).reduce(
        (sum: number, section: { lessons?: unknown[] }) => sum + (section.lessons?.length || 0),
        0
      );
      const watched = p.watchedLessonIds?.length || 0;
      return {
        courseId: p.courseId,
        courseSlug: p.courseSlug,
        courseTitle: course?.title || 'دورة',
        percent: totalLessons > 0 ? Math.round((watched / totalLessons) * 100) : 0,
        completed: !!p.completedAt,
        completedAt: p.completedAt,
      };
    })
    .sort((a, b) => Number(b.completed) - Number(a.completed) || b.percent - a.percent);

  const points = computeStudentPoints(
    userId,
    validProgressDocs,
    validQuizResults.map((q) => ({ percentage: q.percentage })),
    activityLogs.map((a) => a.date)
  );
  const level = getLevel(points.totalPoints);
  const quizAverage =
    validQuizResults.length > 0
      ? Math.round(validQuizResults.reduce((sum, q) => sum + q.percentage, 0) / validQuizResults.length)
      : 0;

  return {
    code: user.skillRecordCode!,
    name: user.name,
    avatar: user.avatar,
    points: points.totalPoints,
    level: level.name,
    nextLevel: level.next?.name,
    pointsToNext: level.next ? level.next.min - points.totalPoints : undefined,
    coursesCompleted: points.coursesCompleted,
    lessonsWatched: points.lessonsWatched,
    quizzesTaken: points.quizzesTaken,
    quizAverage,
    currentStreak: points.currentStreak,
    longestStreak: points.longestStreak,
    courses: courseEntries,
    memberSince: user.createdAt,
  };
}

/** يجلب (أو ينشئ إن لم يوجد) سجل المهارات الحي للطالب الحالي — رابط دائم واحد يتحدّث تلقائيًا */
export async function getMySkillRecord(): Promise<SkillRecordData | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    await connectToDatabase();
    let user = (await User.findById(session.user.id)) as
      | (IUser & { _id: { toString(): string }; save: () => Promise<unknown> })
      | null;
    if (!user) return null;

    if (!user.skillRecordCode) {
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          user.skillRecordCode = generateSkillRecordCode();
          await user.save();
          break;
        } catch (e) {
          const isDuplicateKey = (e as { code?: number })?.code === 11000;
          if (!isDuplicateKey) throw e;
          // كود مكرر بالصدفة — أعد المحاولة بكود جديد
        }
      }
    }

    return buildSkillRecord(user as unknown as IUser & { _id: { toString(): string } });
  } catch (err) {
    console.error('[getMySkillRecord] Error:', err);
    return null;
  }
}

/** يجلب سجل المهارات الحي بواسطة كوده العام — يُستخدم في صفحة العرض العامة /skill-record/[code] */
export async function getSkillRecordByCode(code: string): Promise<SkillRecordData | null> {
  if (!code) return null;
  try {
    await connectToDatabase();
    const user = (await User.findOne({ skillRecordCode: code })) as
      | (IUser & { _id: { toString(): string } })
      | null;
    if (!user) return null;
    return buildSkillRecord(user);
  } catch (err) {
    console.error('[getSkillRecordByCode] Error:', err);
    return null;
  }
}
