import mongoose, { Schema, Document } from 'mongoose';

export interface IInvitationCode extends Document {
  code: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  createdBy: string;
  isUsed: boolean;
  usedBy?: string;
  usedAt?: Date;
  createdAt: Date;
}

const InvitationCodeSchema = new Schema<IInvitationCode>(
  {
    code: { type: String, required: true, unique: true, trim: true },
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    courseTitle: { type: String, required: true },
    createdBy: { type: String, required: true },
    isUsed: { type: Boolean, default: false },
    usedBy: { type: String },
    usedAt: { type: Date },
  },
  { timestamps: true }
);

export const InvitationCode =
  mongoose.models.InvitationCode ?? mongoose.model<IInvitationCode>('InvitationCode', InvitationCodeSchema);
