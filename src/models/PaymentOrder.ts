import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// PaymentOrder — طلب دفع إلكتروني عبر Paymob (محافظ إلكترونية)
// الأسعار هنا تُحسب من السيرفر فقط (لا نثق بأي سعر قادم من المتصفح).
// ============================================================

export type PaymentOrderStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface IPaymentOrderItem {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  /** السعر بالجنيه وقت إنشاء الطلب */
  price: number;
}

export interface IPaymentOrder extends Document {
  userId: string;
  /** مرجع فريد يُرسل إلى Paymob كـ special_reference ويرجع في الـ callback كـ merchant_order_id */
  reference: string;
  items: IPaymentOrderItem[];
  subtotal: number;
  discountCodeId?: string;
  discountCode?: string;
  discountAmount: number;
  /** الإجمالي النهائي بالجنيه */
  amount: number;
  /** الإجمالي بالقروش (amount × 100) — يُقارن مع amount_cents القادم من Paymob */
  amountCents: number;
  currency: 'EGP';
  status: PaymentOrderStatus;
  paymobIntentionId?: string;
  paymobOrderId?: number;
  paymobTransactionId?: number;
  /** نوع المصدر كما يرجع من Paymob (مثلاً wallet) */
  sourceType?: string;
  /** هل تم منح الدورات فعليًا للطالب؟ (يمنع التكرار ويسمح بإعادة المحاولة لو فشل المنح) */
  fulfilled: boolean;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentOrderItemSchema = new Schema<IPaymentOrderItem>(
  {
    courseId: { type: String, required: true },
    courseSlug: { type: String, required: true },
    courseTitle: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const PaymentOrderSchema = new Schema<IPaymentOrder>(
  {
    userId: { type: String, required: true, index: true },
    reference: { type: String, required: true, unique: true },
    items: { type: [PaymentOrderItemSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    discountCodeId: { type: String },
    discountCode: { type: String },
    discountAmount: { type: Number, default: 0 },
    amount: { type: Number, required: true, min: 0 },
    amountCents: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ['EGP'], default: 'EGP' },
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    paymobIntentionId: { type: String },
    paymobOrderId: { type: Number, index: true },
    paymobTransactionId: { type: Number },
    sourceType: { type: String },
    fulfilled: { type: Boolean, default: false },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

PaymentOrderSchema.index({ status: 1, createdAt: -1 });

export const PaymentOrder =
  mongoose.models.PaymentOrder ?? mongoose.model<IPaymentOrder>('PaymentOrder', PaymentOrderSchema);
