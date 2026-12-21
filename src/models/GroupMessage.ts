import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// GroupMessage — رسائل جروب الدورة (كل دورة لها جروب خاص بها)
// يشارك فيه المدرب وكل الطلاب المشتركين في الدورة فقط
// ============================================================

export interface IGroupMessage extends Document {
  courseId: string; // معرّف الدورة صاحبة الجروب
  senderId: string;
  senderRole: 'student' | 'admin';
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
  /** تم تعديل نص الرسالة بعد إرسالها */
  edited: boolean;
  mentions?: { id: string; name: string }[];
  forwarded?: boolean;
  forwardedFrom?: string;
  /** رسالة مثبّتة في أعلى الجروب (المدرب فقط) */
  pinned: boolean;
  /** Soft-delete flag — set when the sender or the admin deletes the message; text/attachment are cleared. */
  deleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const GroupMessageSchema = new Schema<IGroupMessage>(
  {
    courseId: { type: String, required: true },
    senderId: { type: String, required: true },
    senderRole: { type: String, enum: ['student', 'admin'], required: true },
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
    mentions: {
      type: [new Schema({ id: String, name: String }, { _id: false })],
      default: [],
    },
    forwarded: { type: Boolean, default: false },
    forwardedFrom: { type: String },
    pinned: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

GroupMessageSchema.index({ courseId: 1, createdAt: 1 });

export const GroupMessage =
  mongoose.models.GroupMessage ?? mongoose.model<IGroupMessage>('GroupMessage', GroupMessageSchema);
