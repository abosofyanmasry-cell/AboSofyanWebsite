import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// ChatBlock — حظر طالب لطالب آخر في الدردشة الخاصة
// ============================================================

export interface IChatBlock extends Document {
  blockerId: string;
  blockedId: string;
  createdAt: Date;
}

const ChatBlockSchema = new Schema<IChatBlock>(
  {
    blockerId: { type: String, required: true },
    blockedId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ChatBlockSchema.index({ blockerId: 1, blockedId: 1 }, { unique: true });

export const ChatBlock = mongoose.models.ChatBlock ?? mongoose.model<IChatBlock>('ChatBlock', ChatBlockSchema);
