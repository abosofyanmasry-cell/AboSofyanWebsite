import mongoose, { Schema, Document } from 'mongoose';

/**
 * تقييم عام للمنصة (مش لدورة معينة) — يظهر للطالب في لوحة التحكم.
 * كل مستخدم له تقييم واحد بس، قابل للتعديل (upsert).
 */
export interface IPlatformFeedback extends Document {
  userId: string;
  name: string;
  email: string;
  rating: number;
  comment: string;
  /** هل تم إرسال هذا التقييم لـ n8n (إيميل + شيت) بعد؟ */
  notified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PlatformFeedbackSchema = new Schema<IPlatformFeedback>(
  {
    userId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true },
    notified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const PlatformFeedback =
  mongoose.models.PlatformFeedback ??
  mongoose.model<IPlatformFeedback>('PlatformFeedback', PlatformFeedbackSchema);
