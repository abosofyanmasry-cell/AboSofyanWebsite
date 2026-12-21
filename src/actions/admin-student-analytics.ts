'use server';

import { connectToDatabase } from '@/lib/mongodb';
import { Course } from '@/models/Course';
import { Quiz, IQuiz } from '@/models/Quiz';
import { QuizResult } from '@/models/QuizResult';
import { Progress } from '@/models/Progress';
import { Enrollment } from '@/models/Enrollment';
import { ActivityLog } from '@/models/ActivityLog';
import { User, IUser } from '@/models/User';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { computeStudentPoints } from '@/lib/gamification';

export interface TopicPerformance {
  courseTitle: string;
  lessonTitle: string;
  lessonId: string;
  percentage: number;
  score: number;
  total: number;
}

export interface WeakQuestion {
  question: string;
  lessonTitle: string;
  courseTitle: string;
  selectedAnswer: string;
  correctAnswer: string;
}

export interface StudentAnalytics {
  userId: string;
  name: string;
  email: string;
  points: number;
  coursesEnrolled: number;
  coursesCompleted: number;
  lessonsWatched: number;
  quizzesTaken: number;
  overallQuizAverage: number;
  currentStreak: number;
  longestStreak: number;
  /** كل نتائج الاختبارات مرتبة تنازليًا حسب النسبة — بدون اقتصار على أفضل/أسوأ 5 */
  allTopics: TopicPerformance[];
  /** أعلى المواضيع أداءً — نقاط القوة (≥ 70%) */
  strengths: TopicPerformance[];
  /** أدنى المواضيع أداءً — نقاط الضعف تحتاج مراجعة (< 70%) */
  weaknesses: TopicPerformance[];
  /** الأسئلة المحدّدة التي أخطأ فيها الطالب — لمعرفة نوع الخطأ بالضبط لا مجرد الدرس */
  wrongQuestions: WeakQuestion[];
}

const PASS_THRESHOLD = 70;

/** تحليل شامل لطالب واحد: نقاط القوة والضعف + الأسئلة المحدّدة التي أخطأ فيها */
export async function getStudentAnalytics(userId: string): Promise<StudentAnalytics | null> {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return null;

  try {
    await connectToDatabase();

    const [user, quizResults, progressDocs, enrollments, courses, activityLogs] = await Promise.all([
      User.findById(userId).select('name email').lean() as unknown as Promise<IUser | null>,
      QuizResult.find({ userId }).lean() as unknown as Promise<
        {
          courseId: string;
          lessonId: string;
          quizId: string;
          percentage: number;
          score: number;
          total: number;
          answers: { questionId: string; selectedIndex: number; isCorrect: boolean }[];
        }[]
      >,
      Progress.find({ userId }).select('watchedLessonIds completedAt').lean() as unknown as Promise<
        { watchedLessonIds?: string[]; completedAt?: Date }[]
      >,
      Enrollment.find({ userId }).select('courseId').lean() as unknown as Promise<{ courseId: string }[]>,
      Course.find({}).select('title curriculum').lean() as unknown as Promise<
        { _id: unknown; title: string; curriculum?: { lessons?: { _id: string; title: string }[] }[] }[]
      >,
      ActivityLog.find({ userId }).select('date').lean() as unknown as Promise<{ date: string }[]>,
    ]);

    if (!user) return null;

    // خرائط بحث: عنوان الدورة، عنوان الدرس
    const courseTitleById = new Map<string, string>();
    const lessonTitleById = new Map<string, string>();
    for (const c of courses) {
      const id = String(c._id);
      courseTitleById.set(id, c.title);
      for (const section of c.curriculum || []) {
        for (const lesson of section.lessons || []) {
          lessonTitleById.set(lesson._id, lesson.title);
        }
      }
    }

    const quizIds = Array.from(new Set(quizResults.map((q) => q.quizId)));
    const quizzes = (await Quiz.find({ _id: { $in: quizIds } }).lean()) as unknown as IQuiz[];
    const quizById = new Map(quizzes.map((q) => [q._id.toString(), q]));

    const allTopics: TopicPerformance[] = quizResults
      .map((q) => ({
        courseTitle: courseTitleById.get(q.courseId) || 'دورة',
        lessonTitle: lessonTitleById.get(q.lessonId) || 'درس',
        lessonId: q.lessonId,
        percentage: q.percentage,
        score: q.score,
        total: q.total,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    const strengths = allTopics.filter((t) => t.percentage >= PASS_THRESHOLD);
    const weaknesses = [...allTopics].reverse().filter((t) => t.percentage < PASS_THRESHOLD);

    // الأسئلة المحدّدة الخاطئة — نص السؤال، إجابة الطالب، والإجابة الصحيحة
    const wrongQuestions: WeakQuestion[] = [];
    for (const result of quizResults) {
      const quiz = quizById.get(result.quizId);
      if (!quiz) continue;
      for (const answer of result.answers) {
        if (answer.isCorrect) continue;
        const question = quiz.questions.find((qq) => qq._id === answer.questionId);
        if (!question) continue;
        wrongQuestions.push({
          question: question.question,
          lessonTitle: lessonTitleById.get(result.lessonId) || 'درس',
          courseTitle: courseTitleById.get(result.courseId) || 'دورة',
          selectedAnswer: answer.selectedIndex >= 0 ? question.options[answer.selectedIndex] || '—' : 'لم يُجب',
          correctAnswer: question.options[question.correctIndex] || '—',
        });
      }
    }

    const overallQuizAverage =
      quizResults.length > 0
        ? Math.round(quizResults.reduce((sum, q) => sum + q.percentage, 0) / quizResults.length)
        : 0;

    const points = computeStudentPoints(
      userId,
      progressDocs,
      quizResults.map((q) => ({ percentage: q.percentage })),
      activityLogs.map((a) => a.date)
    );

    return {
      userId,
      name: user.name,
      email: user.email,
      points: points.totalPoints,
      coursesEnrolled: enrollments.length,
      coursesCompleted: points.coursesCompleted,
      lessonsWatched: points.lessonsWatched,
      quizzesTaken: points.quizzesTaken,
      overallQuizAverage,
      currentStreak: points.currentStreak,
      longestStreak: points.longestStreak,
      allTopics,
      strengths,
      weaknesses,
      wrongQuestions,
    };
  } catch (err) {
    console.error('[getStudentAnalytics] Error:', err);
    return null;
  }
}
