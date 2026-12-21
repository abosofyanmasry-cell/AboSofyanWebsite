import mongoose, { Schema, Document } from 'mongoose';

/** الحقول الفعلية للمقال — بدون خصائص Mongoose Document */
export interface ArticleData {
  title: string;
  /** الرابط المختصر (يدعم العربية) — فريد */
  slug: string;
  /** ملخص قصير يظهر في البطاقات وفي نتائج المشاركة */
  excerpt: string;
  /** المحتوى بصيغة Markdown مبسّطة (## عنوان، **غامق**، - قوائم، > اقتباس، !> نصيحة، ![صورة](رابط)) */
  content: string;
  coverImage: string;
  category: string;
  tags: string[];
  author: string;
  /** صورة الكاتب (اختيارية) */
  authorImage: string;
  status: 'draft' | 'published';
  isFeatured: boolean;
  publishedAt: Date | null;
  readingMinutes: number;
  views: number;
  metaDescription: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IArticle extends Document, ArticleData {}

const ArticleSchema = new Schema<IArticle>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, trim: true },
    excerpt: { type: String, default: '', trim: true, maxlength: 400 },
    content: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    category: { type: String, default: 'عام', trim: true, maxlength: 60 },
    tags: { type: [String], default: [] },
    author: { type: String, default: 'أبو سفيان', trim: true, maxlength: 80 },
    authorImage: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    isFeatured: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null },
    readingMinutes: { type: Number, default: 1 },
    views: { type: Number, default: 0 },
    metaDescription: { type: String, default: '', trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

ArticleSchema.index({ status: 1, publishedAt: -1 });
ArticleSchema.index({ category: 1 });

export const Article =
  mongoose.models.Article ?? mongoose.model<IArticle>('Article', ArticleSchema);
