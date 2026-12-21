import mongoose, { Schema, Document } from 'mongoose';

export interface IQuizAnswer {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface IQuizResult extends Document {
  userId: string;
  quizId: string;
  lessonId: string;
  courseId: string;
  courseSlug: string;
  score: number;
  total: number;
  percentage: number;
  answers: IQuizAnswer[];
  createdAt: Date;
  updatedAt: Date;
}

const QuizAnswerSchema = new Schema(
  {
    questionId: { type: String, required: true },
    selectedIndex: { type: Number, required: true },
    isCorrect: { type: Boolean, required: true },
  },
  { _id: false }
);

const QuizResultSchema = new Schema<IQuizResult>(
  {
    userId: { type: String, required: true },
    quizId: { type: String, required: true },
    lessonId: { type: String, required: true },
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    percentage: { type: Number, required: true },
    answers: { type: [QuizAnswerSchema], default: [] },
  },
  { timestamps: true }
);

QuizResultSchema.index({ userId: 1, quizId: 1 }, { unique: true });
// أداء: نتائج اختبارات دورة معيّنة
QuizResultSchema.index({ courseId: 1 });

export const QuizResult =
  mongoose.models.QuizResult ?? mongoose.model<IQuizResult>('QuizResult', QuizResultSchema);
