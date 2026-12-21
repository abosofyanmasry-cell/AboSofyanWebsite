import mongoose, { Schema, Document } from 'mongoose';

/**
 * سجل يوم نشاط واحد لكل طالب — يُستخدم فقط لحساب "التتابع اليومي" (streak)
 * في نظام النقاط. يُكتب (upsert) مرة واحدة كحد أقصى لكل طالب/يوم، سواء
 * شاهد درسًا أو حل اختبارًا، فلا يتضخم بعدد الأحداث.
 */
export interface IActivityLog extends Document {
  userId: string;
  /** تاريخ اليوم بصيغة YYYY-MM-DD حسب توقيت الخادم */
  date: string;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>(
  {
    userId: { type: String, required: true },
    date: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

ActivityLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export const ActivityLog =
  mongoose.models.ActivityLog ?? mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);
