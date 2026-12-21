import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// ChatHiddenMessage — رسالة محذوفة أخفاها مستخدم عن نفسه نهائيًا
// ============================================================

export interface IChatHiddenMessage extends Document {
  userId: string;
  kind: 'dm' | 'group' | 'peer';
  messageId: string;
}

const ChatHiddenMessageSchema = new Schema<IChatHiddenMessage>(
  {
    userId: { type: String, required: true },
    kind: { type: String, enum: ['dm', 'group', 'peer'], required: true },
    messageId: { type: String, required: true },
  },
  { timestamps: false }
);

ChatHiddenMessageSchema.index({ userId: 1, kind: 1, messageId: 1 }, { unique: true });

export const ChatHiddenMessage =
  mongoose.models.ChatHiddenMessage ?? mongoose.model<IChatHiddenMessage>('ChatHiddenMessage', ChatHiddenMessageSchema);
