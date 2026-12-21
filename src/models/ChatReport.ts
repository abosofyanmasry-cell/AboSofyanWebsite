import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// ChatReport — بلاغ طالب عن رسالة (يظهر في لوحة المدير + جرس الإشعارات)
// نحتفظ بنسخة من نص الرسالة وقت البلاغ حتى لو حُذفت لاحقًا
// ============================================================

export type ChatReportReason = 'abuse' | 'spam' | 'inappropriate' | 'other';

export interface IChatReport extends Document {
  kind: 'dm' | 'group' | 'peer';
  messageId: string;
  /** معرّف الدورة (للجروبات) */
  courseId?: string;
  courseTitle?: string;
  /** معرّف الطالب صاحب محادثة المدرب (للـ dm) */
  studentId?: string;
  reporterId: string;
  reporterName: string;
  reportedUserId: string;
  reportedUserName: string;
  snapshotText: string;
  snapshotAttachmentType?: 'image' | 'audio' | 'file';
  snapshotAttachmentUrl?: string;
  reason: ChatReportReason;
  note?: string;
  status: 'open' | 'resolved' | 'dismissed';
  handledBy?: string;
  handledAt?: Date;
  createdAt: Date;
}

const ChatReportSchema = new Schema<IChatReport>(
  {
    kind: { type: String, enum: ['dm', 'group', 'peer'], required: true },
    messageId: { type: String, required: true },
    courseId: { type: String },
    courseTitle: { type: String },
    studentId: { type: String },
    reporterId: { type: String, required: true },
    reporterName: { type: String, required: true },
    reportedUserId: { type: String, required: true },
    reportedUserName: { type: String, required: true },
    snapshotText: { type: String, default: '' },
    snapshotAttachmentType: { type: String, enum: ['image', 'audio', 'file'] },
    snapshotAttachmentUrl: { type: String },
    reason: { type: String, enum: ['abuse', 'spam', 'inappropriate', 'other'], required: true },
    note: { type: String, maxlength: 500 },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open' },
    handledBy: { type: String },
    handledAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ChatReportSchema.index({ reporterId: 1, kind: 1, messageId: 1 }, { unique: true });
ChatReportSchema.index({ status: 1, createdAt: -1 });

export const ChatReport = mongoose.models.ChatReport ?? mongoose.model<IChatReport>('ChatReport', ChatReportSchema);
