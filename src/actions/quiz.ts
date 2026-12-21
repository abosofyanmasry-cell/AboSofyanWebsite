'use server';

import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { Quiz, IQuiz } from '@/models/Quiz';
import { QuizResult, IQuizResult } from '@/models/QuizResult';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { logDailyActivity } from '@/lib/activity-log';
import type {
  Quiz as QuizType,
  QuizForStudent,
  QuizResult as QuizResultType,
} from '@/types';

function toQuizType(doc: IQuiz): QuizType {
  return {
    _id: doc._id.toString(),
    courseId: doc.courseId,
    courseSlug: doc.courseSlug,
    lessonId: doc.lessonId,
    lessonTitle: doc.lessonTitle,
    title: doc.title,
    questions: doc.questions.map((q) => ({
      _id: q._id,
      type: q.type,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function toQuizResultType(doc: IQuizResult): QuizResultType {
  return {
    _id: doc._id.toString(),
    userId: doc.userId,
    quizId: doc.quizId,
    lessonId: doc.lessonId,
    courseId: doc.courseId,
    courseSlug: doc.courseSlug,
    score: doc.score,
    total: doc.total,
    percentage: doc.percentage,
    answers: doc.answers,
    createdAt: doc.createdAt,
  };
}

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

export type QuizQuestionInput = {
  _id?: string;
  type: 'mc' | 'tf';
  question: string;
  options: string[];
  correctIndex: number;
};

export type CreateQuizInput = {
  courseId: string;
  courseSlug: string;
  lessonId: string;
  lessonTitle: string;
  title: string;
  questions: QuizQuestionInput[];
};

// ─── Admin: list all quizzes ──────────────────────────────────
export async function getAllQuizzesFromDB(): Promise<QuizType[]> {
  try {
    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) return [];

    await connectToDatabase();
    const docs = await Quiz.find({}).sort({ createdAt: -1 }).lean();
    if (!docs || docs.length === 0) return [];
    return docs.map((d) => toQuizType(d as unknown as IQuiz));
  } catch {
    return [];
  }
}

// ─── Admin: get a single quiz by its lesson ───────────────────
export async function getQuizByLessonForAdmin(lessonId: string): Promise<QuizType | null> {
  try {
    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) return null;

    await connectToDatabase();
    const doc = await Quiz.findOne({ lessonId }).lean();
    if (!doc) return null;
    return toQuizType(doc as unknown as IQuiz);
  } catch {
    return null;
  }
}

// ─── Admin: create a quiz for a lesson ────────────────────────
export async function createQuiz(data: CreateQuizInput) {
  try {
    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) {
      return { success: false, error: 'غير مصرح لك بإضافة اختبار' };
    }

    if (!data.lessonId) {
      return { success: false, error: 'يجب اختيار الدرس المرتبط بالاختبار' };
    }
    if (!data.title?.trim()) {
      return { success: false, error: 'عنوان الاختبار مطلوب' };
    }
    if (!data.questions || data.questions.length === 0) {
      return { success: false, error: 'يجب إضافة سؤال واحد على الأقل' };
    }
    for (const q of data.questions) {
      if (!q.question?.trim()) {
        return { success: false, error: 'نص السؤال مطلوب لجميع الأسئلة' };
      }
      if (!q.options || q.options.length < 2) {
        return { success: false, error: 'يجب أن يحتوي كل سؤال على خيارين على الأقل' };
      }
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        return { success: false, error: 'يجب تحديد إجابة صحيحة صالحة لكل سؤال' };
      }
    }

    await connectToDatabase();

    const existing = await Quiz.findOne({ lessonId: data.lessonId });
    if (existing) {
      return { success: false, error: 'يوجد اختبار مرتبط بهذا الدرس بالفعل، يمكنك تعديله بدلاً من إضافة اختبار جديد' };
    }

    const doc = await Quiz.create({
      courseId: data.courseId,
      courseSlug: data.courseSlug,
      lessonId: data.lessonId,
      lessonTitle: data.lessonTitle,
      title: data.title,
      questions: data.questions.map((q) => ({
        _id: q._id || generateId(),
        type: q.type,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
      })),
    });

    return { success: true, quiz: toQuizType(doc.toObject() as unknown as IQuiz) };
  } catch (err) {
    console.error('[createQuiz] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إنشاء الاختبار' };
  }
}

// ─── Admin: update a quiz ─────────────────────────────────────
export async function updateQuiz(id: string, data: Partial<CreateQuizInput>) {
  try {
    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) {
      return { success: false, error: 'غير مصرح لك بتعديل هذا الاختبار' };
    }

    if (data.title !== undefined && !data.title.trim()) {
      return { success: false, error: 'عنوان الاختبار مطلوب' };
    }
    if (data.questions) {
      if (data.questions.length === 0) {
        return { success: false, error: 'يجب إضافة سؤال واحد على الأقل' };
      }
      for (const q of data.questions) {
        if (!q.question?.trim()) {
          return { success: false, error: 'نص السؤال مطلوب لجميع الأسئلة' };
        }
        if (!q.options || q.options.length < 2) {
          return { success: false, error: 'يجب أن يحتوي كل سؤال على خيارين على الأقل' };
        }
        if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
          return { success: false, error: 'يجب تحديد إجابة صحيحة صالحة لكل سؤال' };
        }
      }
    }

    await connectToDatabase();

    const existing = await Quiz.findById(id);
    if (!existing) {
      return { success: false, error: 'الاختبار غير موجود' };
    }

    const updatePayload: Record<string, unknown> = { ...data };
    if (data.questions) {
      updatePayload.questions = data.questions.map((q) => ({
        _id: q._id || generateId(),
        type: q.type,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
      }));
    }

    const updated = await Quiz.findByIdAndUpdate(id, { $set: updatePayload }, { new: true }).lean();
    if (!updated) {
      return { success: false, error: 'فشل تحديث الاختبار' };
    }

    return { success: true, quiz: toQuizType(updated as unknown as IQuiz) };
  } catch (err) {
    console.error('[updateQuiz] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث الاختبار' };
  }
}

// ─── Admin: delete a quiz ─────────────────────────────────────
export async function deleteQuiz(id: string) {
  try {
    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) {
      return { success: false, error: 'غير مصرح لك بحذف هذا الاختبار' };
    }

    await connectToDatabase();

    const existing = await Quiz.findById(id);
    if (!existing) {
      return { success: false, error: 'الاختبار غير موجود' };
    }

    await Quiz.findByIdAndDelete(id);
    // Clean up any student results tied to this quiz so no orphaned data remains.
    await QuizResult.deleteMany({ quizId: id });

    return { success: true };
  } catch (err) {
    console.error('[deleteQuiz] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الاختبار' };
  }
}

// ─── Student: fetch quiz for a lesson (no correct answers included) ──
export async function getQuizForLesson(lessonId: string): Promise<QuizForStudent | null> {
  try {
    await connectToDatabase();
    const doc = await Quiz.findOne({ lessonId }).lean();
    if (!doc) return null;
    const quiz = doc as unknown as IQuiz;
    return {
      _id: quiz._id.toString(),
      lessonId: quiz.lessonId,
      title: quiz.title,
      questions: quiz.questions.map((q) => ({
        _id: q._id,
        type: q.type,
        question: q.question,
        options: q.options,
      })),
    };
  } catch {
    return null;
  }
}

// ─── Student: fetch my previous result for a lesson's quiz (if any) ──
export async function getMyQuizResult(lessonId: string): Promise<QuizResultType | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  try {
    await connectToDatabase();
    const doc = await QuizResult.findOne({ userId: session.user.id, lessonId }).lean();
    if (!doc) return null;
    return toQuizResultType(doc as unknown as IQuizResult);
  } catch {
    return null;
  }
}

export type QuizSubmissionInput = {
  questionId: string;
  selectedIndex: number;
}[];

// ─── Student: submit answers, grade server-side, store the result ────
export async function submitQuizAttempt(
  lessonId: string,
  courseId: string,
  courseSlug: string,
  answers: QuizSubmissionInput
): Promise<{ success: boolean; error?: string; result?: QuizResultType }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: 'يجب تسجيل الدخول لحل الاختبار' };
  }

  try {
    await connectToDatabase();

    const quizDoc = await Quiz.findOne({ lessonId }).lean();
    if (!quizDoc) {
      return { success: false, error: 'الاختبار غير موجود' };
    }
    const quiz = quizDoc as unknown as IQuiz;

    const gradedAnswers: { questionId: string; selectedIndex: number; isCorrect: boolean }[] = [];
    let score = 0;

    for (const question of quiz.questions) {
      const submitted = answers.find((a) => a.questionId === question._id);
      const selectedIndex = submitted ? submitted.selectedIndex : -1;
      const isCorrect = selectedIndex === question.correctIndex;
      if (isCorrect) score += 1;
      gradedAnswers.push({ questionId: question._id, selectedIndex, isCorrect });
    }

    const total = quiz.questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

    const saved = await QuizResult.findOneAndUpdate(
      { userId: session.user.id, quizId: quiz._id.toString() },
      {
        $set: {
          userId: session.user.id,
          quizId: quiz._id.toString(),
          lessonId,
          courseId,
          courseSlug,
          score,
          total,
          percentage,
          answers: gradedAnswers,
        },
      },
      { upsert: true, new: true }
    ).lean();

    // نسجّل نشاط اليوم لحساب الانتظام (streak) في نظام النقاط — لا يوقف العملية لو فشل
    logDailyActivity(session.user.id).catch(() => {});

    return { success: true, result: toQuizResultType(saved as unknown as IQuizResult) };
  } catch (err) {
    console.error('[submitQuizAttempt] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إرسال الإجابات' };
  }
}
