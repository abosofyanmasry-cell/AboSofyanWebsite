import mongoose, { Schema, Document } from 'mongoose';

export interface ICourse extends Document {
  title: string;
  slug: string;
  description: string;
  type: 'course' | 'bundle';
  price: number;
  originalPrice?: number;
  /** Price in USD shown to visitors browsing from outside Egypt. Set independently in the admin panel — not auto-converted from the EGP price. */
  priceUSD?: number;
  /** Original (pre-discount) USD price, mirrors originalPrice but in USD. */
  originalPriceUSD?: number;
  thumbnail: string;
  /** Promotional trailer that autoplays (muted) when a visitor opens the course page */
  promoVideoUrl?: string;
  categories: string[];
  instructor: {
    name: string;
    title?: string;
    avatar?: string;
  };
  curriculum: {
    _id: string;
    title: string;
    order: number;
    lessons: {
      _id: string;
      title: string;
      duration: string;
      isPreview: boolean;
      order: number;
      videoUrl?: string;
      /** Downloadable files (PDF, worksheets, links) attached to this lesson */
      resources?: { title: string; url: string }[];
      /** نبذة عن الدرس */
      description?: string;
      /** فصول الفيديو (نقاط زمنية بالثواني) */
      chapters?: { title: string; time: number }[];
    }[];
  }[];
  rating: number;
  reviewCount?: number;
  studentCount: number;
  duration: string;
  badge?: 'new' | 'popular' | 'trending' | 'sale';
  learnings?: string[];
  prerequisites?: string[];
  targetAudience?: string[];
  showReviews?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LessonSchema = new Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    duration: { type: String, required: true },
    isPreview: { type: Boolean, default: false },
    order: { type: Number, required: true },
    videoUrl: { type: String },
    resources: {
      type: [{ title: { type: String, required: true }, url: { type: String, required: true } }],
      default: [],
    },
    description: { type: String, default: '' },
    chapters: {
      type: [
        {
          title: { type: String, required: true, trim: true },
          time: { type: Number, required: true, min: 0 },
          _id: false,
        },
      ],
      default: [],
    },
  },
  { _id: false }
);

const CurriculumSectionSchema = new Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    order: { type: Number, required: true },
    lessons: { type: [LessonSchema], default: [] },
  },
  { _id: false }
);

const CourseSchema = new Schema<ICourse>(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['course', 'bundle'], required: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    priceUSD: { type: Number, min: 0 },
    originalPriceUSD: { type: Number, min: 0 },
    thumbnail: { type: String, default: '' },
    promoVideoUrl: { type: String },
    categories: { type: [String], default: [] },
    instructor: {
      name: { type: String, required: true },
      title: { type: String },
      avatar: { type: String },
    },
    curriculum: { type: [CurriculumSectionSchema], default: [] },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    studentCount: { type: Number, default: 0 },
    duration: { type: String, default: '' },
    badge: { type: String, enum: ['new', 'popular', 'trending', 'sale'] },
    learnings: { type: [String], default: [] },
    prerequisites: { type: [String], default: [] },
    targetAudience: { type: [String], default: [] },
    showReviews: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CourseSchema.index({ type: 1 });
CourseSchema.index({ categories: 1 });

export const Course =
  mongoose.models.Course ?? mongoose.model<ICourse>('Course', CourseSchema);
