'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Progress } from '@/models/Progress';
import { QuizResult } from '@/models/QuizResult';
import { ActivityLog } from '@/models/ActivityLog';
import { User, IUser } from '@/models/User';
import { Course } from '@/models/Course';
import { computeStudentPoints, getLevel, StudentPointsBreakdown } from '@/lib/gamification';

export interface LeaderboardRow {
  userId: string;
  name: string;
  avatar?: string;
  points: number;
  level: string;
  coursesCompleted: number;
  lessonsWatched: number;
  quizzesTaken: number;
  currentStreak: number;
  rank: number;
}

/** يحسب نقاط كل الطلاب دفعة واحدة (بدون تخزين — محسوبة لحظيًا من التقدم الفعلي) */
async function computeAllStudentsPoints(): Promise<Map<string, StudentPointsBreakdown>> {
  await connectToDatabase();

  // نجيب قائمة الدورات الموجودة فعليًا (مش المحذوفة) عشان نستبعد أي تقدّم
  // أو نتيجة اختبار قديمة مرتبطة بدورة اتحذفت من احتساب النقاط ولوحة الصدارة
  const existingCourseIds = new Set(
    (await Course.find({}).select('_id').lean()).map((c) => String(c._id))
  );

  const [progressDocsRaw, quizResultsRaw, activityLogs] = await Promise.all([
    Progress.find({}).select('userId courseId watchedLessonIds completedAt').lean() as unknown as Promise<
      { userId: string; courseId: string; watchedLessonIds?: string[]; completedAt?: Date }[]
    >,
    QuizResult.find({}).select('userId courseId percentage').lean() as unknown as Promise<
      { userId: string; courseId: string; percentage: number }[]
    >,
    ActivityLog.find({}).select('userId date').lean() as unknown as Promise<
      { userId: string; date: string }[]
    >,
  ]);

  const progressDocs = progressDocsRaw.filter((p) => existingCourseIds.has(p.courseId));
  const quizResults = quizResultsRaw.filter((q) => existingCourseIds.has(q.courseId));

  const progressByUser = new Map<string, { watchedLessonIds?: string[]; completedAt?: Date }[]>();
  for (const p of progressDocs) {
    const list = progressByUser.get(p.userId) || [];
    list.push(p);
    progressByUser.set(p.userId, list);
  }

  const quizByUser = new Map<string, { percentage: number }[]>();
  for (const q of quizResults) {
    const list = quizByUser.get(q.userId) || [];
    list.push({ percentage: q.percentage });
    quizByUser.set(q.userId, list);
  }

  const activityByUser = new Map<string, string[]>();
  for (const a of activityLogs) {
    const list = activityByUser.get(a.userId) || [];
    list.push(a.date);
    activityByUser.set(a.userId, list);
  }

  const userIds = new Set<string>([
    ...Array.from(progressByUser.keys()),
    ...Array.from(quizByUser.keys()),
  ]);
  const result = new Map<string, StudentPointsBreakdown>();
  Array.from(userIds).forEach((userId) => {
    result.set(
      userId,
      computeStudentPoints(
        userId,
        progressByUser.get(userId) || [],
        quizByUser.get(userId) || [],
        activityByUser.get(userId) || []
      )
    );
  });
  return result;
}

/** لوحة الصدارة العامة — أفضل الطلاب بناءً على النقاط عبر كل الدورات */
export async function getLeaderboard(limit = 50): Promise<LeaderboardRow[]> {
  try {
    const pointsMap = await computeAllStudentsPoints();
    if (pointsMap.size === 0) return [];

    const userIds = Array.from(pointsMap.keys());
    const users = (await User.find({ _id: { $in: userIds } })
      .select('name avatar')
      .lean()) as unknown as (IUser & { _id: { toString(): string } })[];

    const userById = new Map<string, IUser>();
    for (const u of users) userById.set(u._id.toString(), u);

    const rows = Array.from(pointsMap.values())
      .filter((p) => userById.has(p.userId) && p.totalPoints > 0)
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .slice(0, limit)
      .map((p, i) => {
        const user = userById.get(p.userId)!;
        return {
          userId: p.userId,
          name: user.name,
          avatar: user.avatar,
          points: p.totalPoints,
          level: getLevel(p.totalPoints).name,
          coursesCompleted: p.coursesCompleted,
          lessonsWatched: p.lessonsWatched,
          quizzesTaken: p.quizzesTaken,
          currentStreak: p.currentStreak,
          rank: i + 1,
        };
      });

    return rows;
  } catch (err) {
    console.error('[getLeaderboard] Error:', err);
    return [];
  }
}

/** نقاط ورتبة الطالب الحالي (حتى لو لم يكن ضمن أفضل N في اللوحة) */
export async function getMyLeaderboardStanding(): Promise<{
  points: number;
  level: string;
  nextLevel?: string;
  pointsToNext?: number;
  rank: number;
  totalStudents: number;
} | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    const pointsMap = await computeAllStudentsPoints();
    const all = Array.from(pointsMap.values()).sort((a, b) => b.totalPoints - a.totalPoints);
    const myIndex = all.findIndex((p) => p.userId === session.user!.id);
    const myPoints = myIndex >= 0 ? all[myIndex].totalPoints : 0;
    const level = getLevel(myPoints);

    return {
      points: myPoints,
      level: level.name,
      nextLevel: level.next?.name,
      pointsToNext: level.next ? level.next.min - myPoints : undefined,
      rank: myIndex >= 0 ? myIndex + 1 : all.length + 1,
      totalStudents: Math.max(all.length, myIndex >= 0 ? all.length : all.length + 1),
    };
  } catch (err) {
    console.error('[getMyLeaderboardStanding] Error:', err);
    return null;
  }
}
