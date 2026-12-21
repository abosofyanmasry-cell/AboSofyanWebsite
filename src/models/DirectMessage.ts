import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// DirectMessage — رسائل خاصة بين طالبين (طالب ↔ طالب)
// conversationId = معرّفا الطرفين مرتبان أبجديًا ومفصولان بـ "_"
// ============================================================

export interface IDirectMessage extends Document {
  conversationId: string;
  senderId: string;
  recipientId: string;
  senderName: string;
  senderAvatar?: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  /** معرّف ألبوم الصور (صور أُرسلت معًا) */
  albumId?: string;
  attachmentType?: 'image' | 'audio' | 'file';
  replyTo?: { id: string; senderName: string; text: string; attachmentType?: 'image' | 'audio' | 'file' };
  reactions: { emoji: string; userIds: string[] }[];
  edited: boolean;
  forwarded?: boolean;
  forwardedFrom?: string;
  /** وقت قراءة المستقبِل للرسالة — فارغ = لم تُقرأ بعد */
  readAt?: Date;
  deleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DirectMessageSchema = new Schema<IDirectMessage>(
  {
    conversationId: { type: String, required: true },
    senderId: { type: String, required: true },
    recipientId: { type: String, required: true, index: true },
    senderName: { type: String, required: true, trim: true },
    senderAvatar: { type: String },
    text: { type: String, default: '', trim: true, maxlength: 4000 },
    attachmentUrl: { type: String },
    attachmentName: { type: String, maxlength: 200 },
    albumId: { type: String, maxlength: 60 },
    attachmentType: { type: String, enum: ['image', 'audio', 'file'] },
    replyTo: {
      type: new Schema(
        {
          id: String,
          senderName: String,
          text: String,
          attachmentType: { type: String, enum: ['image', 'audio', 'file'] },
        },
        { _id: false }
      ),
      default: undefined,
    },
    reactions: {
      type: [new Schema({ emoji: String, userIds: [String] }, { _id: false })],
      default: [],
    },
    edited: { type: Boolean, default: false },
    forwarded: { type: Boolean, default: false },
    forwardedFrom: { type: String },
    readAt: { type: Date },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

DirectMessageSchema.index({ conversationId: 1, createdAt: 1 });
DirectMessageSchema.index({ recipientId: 1, readAt: 1 });

export const DirectMessage =
  mongoose.models.DirectMessage ?? mongoose.model<IDirectMessage>('DirectMessage', DirectMessageSchema);

/** معرّف محادثة ثابت بين مستخدمين بغض النظر عن ترتيبهما */
export function peerConversationId(a: string, b: string): string {
  return [a, b].sort().join('_');
}
