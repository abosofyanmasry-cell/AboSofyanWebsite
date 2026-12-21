import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// ChatImageUsage — سجل صور أرسلها مستخدم (لحساب الحد اليومي)
// يبقى السجل حتى لو حُذفت الرسالة، فلا يمكن الالتفاف على الحد بالحذف
// ============================================================

export interface IChatImageUsage extends Document {
  userId: string;
  createdAt: Date;
}

const ChatImageUsageSchema = new Schema<IChatImageUsage>(
  {
    userId: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date(), expires: 60 * 60 * 48 },
  },
  { timestamps: false }
);

ChatImageUsageSchema.index({ userId: 1, createdAt: 1 });

export const ChatImageUsage =
  mongoose.models.ChatImageUsage ?? mongoose.model<IChatImageUsage>('ChatImageUsage', ChatImageUsageSchema);
