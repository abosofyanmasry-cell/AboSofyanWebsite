import mongoose, { Schema, Document } from 'mongoose';

export interface IProgress extends Document {
  userId: string;
  courseId: string;
  courseSlug: string;
  watchedLessonIds: string[];
  lastLessonId?: string;
  /**
   * موضع التوقف في كل فيديو: المفتاح = معرّف الدرس (بعد استبدال . و $ بـ _)
   * والقيمة = الثانية التي توقف عندها الطالب + مدة الفيديو الكلية
   */
  positions?: Record<string, { seconds: number; duration: number; updatedAt: Date }>;
  /** آخر مرة شاهد فيها الطالب أي فيديو في هذه الدورة */
  lastWatchedAt?: Date;
  /** Set once, the first time the student finishes every lesson in the course — used as the certificate's completion date */
  completedAt?: Date;
  /** Unique code generated once alongside completedAt, printed on the certificate and used to verify it publicly */
  certificateCode?: string;
  updatedAt: Date;
  createdAt: Date;
}

const ProgressSchema = new Schema<IProgress>(
  {
    userId: { type: String, required: true },
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    watchedLessonIds: { type: [String], default: [] },
    lastLessonId: { type: String },
    positions: { type: Schema.Types.Mixed, default: {} },
    lastWatchedAt: { type: Date },
    completedAt: { type: Date },
    certificateCode: { type: String },
  },
  { timestamps: true }
);

ProgressSchema.index({ certificateCode: 1 }, { unique: true, sparse: true });

ProgressSchema.index({ userId: 1, courseId: 1 }, { unique: true });
// أداء: إحصاءات تقدّم طلاب دورة معيّنة
ProgressSchema.index({ courseId: 1 });

export const Progress =
  mongoose.models.Progress ?? mongoose.model<IProgress>('Progress', ProgressSchema);
