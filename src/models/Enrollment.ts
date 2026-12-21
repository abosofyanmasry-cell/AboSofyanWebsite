import mongoose, { Schema, Document } from 'mongoose';

export interface IEnrollment extends Document {
  userId: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  grantedAt: Date;
}

const EnrollmentSchema = new Schema<IEnrollment>(
  {
    userId: { type: String, required: true },
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    courseTitle: { type: String, required: true },
    grantedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

EnrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });
// أداء: عدّ طلاب دورة معيّنة، ورسوم التسجيلات الشهرية في لوحة المدير
EnrollmentSchema.index({ courseId: 1 });
EnrollmentSchema.index({ createdAt: -1 });

export const Enrollment =
  mongoose.models.Enrollment ?? mongoose.model<IEnrollment>('Enrollment', EnrollmentSchema);
