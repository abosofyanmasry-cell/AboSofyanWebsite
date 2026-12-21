import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// Message — رسائل الدردشة النصية بين الطالب والمدرب فقط
// كل محادثة مرتبطة بـ studentId (المدرب واحد فقط في الموقع)
// ============================================================

export interface IMessage extends Document {
  studentId: string; // معرّف الطالب صاحب المحادثة (سواء كان هو المرسل أو المستقبل)
  senderId: string; // معرّف من أرسل هذه الرسالة تحديدًا
  senderRole: 'student' | 'admin';
  senderName: string;
  text: string;
  attachmentUrl?: string;
  attachmentName?: string;
  /** معرّف ألبوم الصور (صور أُرسلت معًا) */
  albumId?: string;
  attachmentType?: 'image' | 'audio' | 'file';
  readByAdmin: boolean;
  readByStudent: boolean;
  replyTo?: { id: string; senderName: string; text: string; attachmentType?: 'image' | 'audio' | 'file' };
  reactions: { emoji: string; userIds: string[] }[];
  /** تم تعديل نص الرسالة بعد إرسالها */
  edited: boolean;
  forwarded?: boolean;
  forwardedFrom?: string;
  /** Soft-delete flag — set when the sender or the admin deletes the message; text/attachment are cleared. */
  deleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    studentId: { type: String, required: true },
    senderId: { type: String, required: true },
    senderRole: { type: String, enum: ['student', 'admin'], required: true },
    senderName: { type: String, required: true, trim: true },
    text: { type: String, default: '', trim: true, maxlength: 4000 },
    attachmentUrl: { type: String },
    attachmentName: { type: String, maxlength: 200 },
    albumId: { type: String, maxlength: 60 },
    attachmentType: { type: String, enum: ['image', 'audio', 'file'] },
    readByAdmin: { type: Boolean, default: false },
    readByStudent: { type: Boolean, default: false },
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
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// يخدم الترتيب التصاعدي والتنازلي (قراءة عكسية) + آخر رسالة لكل طالب في صندوق المدرب
MessageSchema.index({ studentId: 1, createdAt: -1 });
// فهرس جزئي صغير جدًا: الرسائل غير المقروءة للمدرب فقط (شارة الدردشة والإشعارات تُستدعى كل 30-45 ثانية)
MessageSchema.index(
  { senderRole: 1, studentId: 1 },
  { partialFilterExpression: { readByAdmin: false }, name: 'unread_by_admin_partial' }
);

export const Message =
  mongoose.models.Message ?? mongoose.model<IMessage>('Message', MessageSchema);
