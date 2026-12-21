import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// SiteMaintenance — وثيقة واحدة (key: "main")
// وضع الصيانة: لو enabled = true يعرض الموقع للزوار شاشة الرسالة فقط
// (بدون أي استعلامات لقاعدة البيانات) لتخفيف الضغط على الـ CPU.
// ============================================================

export interface ISiteMaintenance extends Document {
  key: string;
  enabled: boolean;
  message: string;
  updatedBy?: string;
  updatedAt?: Date;
}

const SiteMaintenanceSchema = new Schema<ISiteMaintenance>(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    enabled: { type: Boolean, default: false },
    message: { type: String, default: '', maxlength: 2000 },
    updatedBy: { type: String },
  },
  { timestamps: true }
);

export const SiteMaintenance =
  (mongoose.models.SiteMaintenance as mongoose.Model<ISiteMaintenance>) ||
  mongoose.model<ISiteMaintenance>('SiteMaintenance', SiteMaintenanceSchema);
