import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// ChatReadState — آخر وقت قرأ فيه مستخدم محادثة معيّنة (للجروبات)
// يُستخدم لحساب عدّاد الرسائل غير المقروءة لكل جروب
// ============================================================

export interface IChatReadState extends Document {
  userId: string;
  /** مفتاح المحادثة، مثل: group:<courseId> */
  key: string;
  lastReadAt: Date;
}

const ChatReadStateSchema = new Schema<IChatReadState>(
  {
    userId: { type: String, required: true },
    key: { type: String, required: true },
    lastReadAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: false }
);

ChatReadStateSchema.index({ userId: 1, key: 1 }, { unique: true });

export const ChatReadState =
  mongoose.models.ChatReadState ?? mongoose.model<IChatReadState>('ChatReadState', ChatReadStateSchema);
