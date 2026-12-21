import mongoose, { Schema, Document } from 'mongoose';

export interface IQuizQuestion {
  _id: string;
  type: 'mc' | 'tf';
  question: string;
  /** For 'mc': the list of choices. For 'tf': always ['صح', 'خطأ']. */
  options: string[];
  /** Index into `options` of the correct answer. */
  correctIndex: number;
}

export interface IQuiz extends Document {
  courseId: string;
  courseSlug: string;
  lessonId: string;
  lessonTitle: string;
  title: string;
  questions: IQuizQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

const QuizQuestionSchema = new Schema(
  {
    _id: { type: String, required: true },
    type: { type: String, enum: ['mc', 'tf'], required: true },
    question: { type: String, required: true, trim: true },
    options: { type: [String], required: true },
    correctIndex: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const QuizSchema = new Schema<IQuiz>(
  {
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    lessonId: { type: String, required: true, unique: true },
    lessonTitle: { type: String, default: '' },
    title: { type: String, required: true, trim: true },
    questions: { type: [QuizQuestionSchema], default: [] },
  },
  { timestamps: true }
);

QuizSchema.index({ courseId: 1 });

export const Quiz = mongoose.models.Quiz ?? mongoose.model<IQuiz>('Quiz', QuizSchema);
