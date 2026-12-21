import mongoose, { Schema, Document } from 'mongoose';

/**
 * سجل تدقيق: كل مرة يدخل فيها مدير/مدرب بحساب طالب لحل مشكلته.
 * يُنشأ عند بدء الدخول ويُغلق (endedAt) عند الخروج.
 */
export interface IImpersonationLog extends Document {
  actorId: string;
  actorEmail: string;
  targetId: string;
  targetEmail: string;
  startedAt: Date;
  endedAt?: Date;
}

const ImpersonationLogSchema = new Schema<IImpersonationLog>({
  actorId: { type: String, required: true, index: true },
  actorEmail: { type: String, required: true },
  targetId: { type: String, required: true, index: true },
  targetEmail: { type: String, required: true },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date },
});

export const ImpersonationLog =
  mongoose.models.ImpersonationLog ??
  mongoose.model<IImpersonationLog>('ImpersonationLog', ImpersonationLogSchema);
