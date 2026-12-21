import mongoose, { Schema, Document } from 'mongoose';

/** الحقول الفعلية للكود — بدون خصائص Mongoose Document (save, remove...) */
export interface DiscountCodeData {
  /** الكود اللي بيدخله الطالب (يتخزن بحروف كابيتال دايمًا) */
  code: string;
  /** نوع الخصم: نسبة مئوية أو مبلغ ثابت بالجنيه */
  type: 'percentage' | 'fixed';
  /** قيمة الخصم — نسبة (1-100) لو النوع percentage، أو مبلغ بالجنيه لو fixed */
  value: number;
  /**
   * لو true: الكود يُطبَّق فوق خصم الدورة الحالي (السعر بعد الخصم الأصلي).
   * لو false: الكود يلغي خصم الدورة أولاً ويُطبَّق على السعر الأصلي بدلاً منه.
   */
  stackWithCourseDiscount: boolean;
  isActive: boolean;
  /** تاريخ انتهاء الصلاحية (اختياري) */
  expiresAt?: Date | null;
  /** الحد الأقصى لعدد مرات الاستخدام (اختياري — بدون حد لو فاضي) */
  maxUses?: number | null;
  usedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IDiscountCode extends Document, DiscountCodeData {}

const DiscountCodeSchema = new Schema<IDiscountCode>(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    type: { type: String, enum: ['percentage', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    stackWithCourseDiscount: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
    maxUses: { type: Number, default: null },
    usedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

DiscountCodeSchema.index({ isActive: 1 });

export const DiscountCode =
  mongoose.models.DiscountCode ?? mongoose.model<IDiscountCode>('DiscountCode', DiscountCodeSchema);
