import mongoose, { Schema, Document } from 'mongoose';

/**
 * ملاحظة شخصية يكتبها الطالب أثناء مشاهدة درس — مرتبطة بثانية محددة في الفيديو.
 * خاصة بصاحبها فقط (لا يراها المدير ولا باقي الطلاب).
 */
export interface ILessonNote extends Document {
  userId: string;
  courseId: string;
  lessonId: string;
  /** الثانية داخل الفيديو؛ null لو الفيديو لا يدعم قراءة الوقت */
  seconds: number | null;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const LessonNoteSchema = new Schema<ILessonNote>(
  {
    userId: { type: String, required: true },
    courseId: { type: String, required: true },
    lessonId: { type: String, required: true },
    seconds: { type: Number, default: null, min: 0 },
    text: { type: String, required: true, trim: true, maxlength: 1500 },
  },
  { timestamps: true }
);

LessonNoteSchema.index({ userId: 1, courseId: 1, lessonId: 1, seconds: 1 });

export const LessonNote =
  mongoose.models.LessonNote ?? mongoose.model<ILessonNote>('LessonNote', LessonNoteSchema);
