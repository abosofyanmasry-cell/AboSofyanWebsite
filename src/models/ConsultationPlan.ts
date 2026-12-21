import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// ConsultationPlan — باقات الاستشارات (يديرها المدير من لوحة التحكم)
// ============================================================

export interface IConsultationPlan extends Document {
  title: string;
  duration: string;
  type: 'online' | 'offline' | 'full';
  price: number;
  description: string;
  idealFor: string[];
  features: string[];
  isPopular?: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const ConsultationPlanSchema = new Schema<IConsultationPlan>(
  {
    title: { type: String, required: true },
    duration: { type: String, default: '' },
    type: { type: String, enum: ['online', 'offline', 'full'], default: 'online' },
    price: { type: Number, required: true, default: 0 },
    description: { type: String, default: '' },
    idealFor: { type: [String], default: [] },
    features: { type: [String], default: [] },
    isPopular: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ConsultationPlan =
  mongoose.models.ConsultationPlan ??
  mongoose.model<IConsultationPlan>('ConsultationPlan', ConsultationPlanSchema);
