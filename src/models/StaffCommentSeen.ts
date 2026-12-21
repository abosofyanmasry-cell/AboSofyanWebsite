import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// StaffCommentSeen — آخر وقت شاف فيه مدير/مشرف تعليقات الدروس.
// يُستخدم لحساب عدد التعليقات الجديدة (غير المقروءة) في جرس الإشعارات.
// ============================================================

export interface IStaffCommentSeen extends Document {
  userId: string;
  lastSeenAt: Date;
}

const StaffCommentSeenSchema = new Schema<IStaffCommentSeen>(
  {
    userId: { type: String, required: true, unique: true },
    lastSeenAt: { type: Date, default: () => new Date(0) },
  },
  { timestamps: true }
);

export const StaffCommentSeen =
  mongoose.models.StaffCommentSeen ??
  mongoose.model<IStaffCommentSeen>('StaffCommentSeen', StaffCommentSeenSchema);
