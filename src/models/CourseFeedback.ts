import mongoose, { Schema, Document } from 'mongoose';

/**
 * تقييم سريع للدورة كاملة — بيظهر في نافذة كبيرة بعد إنهاء أي درس في الدورة،
 * كطريقة سهلة ومنفصلة لتقييم الدورة من غير الحاجة للذهاب لصفحة الدورة وكتابة
 * مراجعة رسمية (Review). كل طالب له تقييم واحد لكل دورة، قابل للتحديث في أي
 * وقت (upsert) — فبيتحدّث نفسه لو قيّم تاني بعد درس تاني في نفس الدورة.
 * بتترسل لـ n8n بنفس أسلوب تقييمات المنصة العامة (PlatformFeedback).
 */
export interface ICourseFeedback extends Document {
  userId: string;
  name: string;
  email: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  /** آخر درس كان الطالب بيشاهده وقت التقييم — للسياق بس، مش جزء من مفتاح التقييم */
  lastLessonId?: string;
  lastLessonTitle?: string;
  rating: number;
  comment: string;
  /** هل تم إرسال هذا التقييم لـ n8n بعد؟ */
  notified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CourseFeedbackSchema = new Schema<ICourseFeedback>(
  {
    userId: { type: String, required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    courseTitle: { type: String, default: '' },
    lastLessonId: { type: String },
    lastLessonTitle: { type: String },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true },
    notified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// تقييم واحد لكل طالب لكل دورة (مش لكل درس)
CourseFeedbackSchema.index({ userId: 1, courseId: 1 }, { unique: true });

export const CourseFeedback =
  mongoose.models.CourseFeedback ??
  mongoose.model<ICourseFeedback>('CourseFeedback', CourseFeedbackSchema);
