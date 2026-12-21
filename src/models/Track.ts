import mongoose, { Schema, Document } from 'mongoose';

// ============================================================
// Track — مسارات التعلّم (يديرها المدير من لوحة التحكم)
// المسار = مجموعة دورات مرتّبة بالتسلسل الصحيح
// ============================================================

export interface ITrack extends Document {
  title: string;
  slug: string;
  description: string;
  image: string;
  level: string;
  /** slugs الدورات داخل المسار بالترتيب */
  courseSlugs: string[];
  /** سعر المسار بالجنيه (0 = غير محدد/مجاني) */
  price: number;
  /** سعر المسار بالدولار للزوار الأجانب (اختياري) */
  priceUSD?: number;
  /** نسبة الخصم المئوية (0–99) */
  discountPercent: number;
  /** تاريخ انتهاء الخصم (ISO) — فارغ = بلا نهاية */
  discountEndsAt?: Date | null;
  /** ماذا سيتعلّم الطالب في المسار (نقاط قصيرة) */
  outcomes: string[];
  /** مسار مميّز: يظهر أولًا وبشارة «مميّز» */
  isFeatured: boolean;
  isPublished: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const TrackSchema = new Schema<ITrack>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    level: { type: String, default: '' },
    courseSlugs: { type: [String], default: [] },
    price: { type: Number, default: 0, min: 0 },
    priceUSD: { type: Number, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 99 },
    discountEndsAt: { type: Date, default: null },
    outcomes: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Track = mongoose.models.Track ?? mongoose.model<ITrack>('Track', TrackSchema);
