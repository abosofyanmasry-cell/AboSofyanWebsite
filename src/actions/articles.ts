'use server';

import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { Article, ArticleData } from '@/models/Article';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { estimateReadingMinutes, slugify } from '@/lib/article-utils';

// ─── Types ──────────────────────────────────────────────────

export interface ArticleListItem {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  category: string;
  tags: string[];
  author: string;
  authorImage: string;
  status: 'draft' | 'published';
  isFeatured: boolean;
  publishedAt: string | null;
  readingMinutes: number;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface ArticleFull extends ArticleListItem {
  content: string;
  metaDescription: string;
}

export interface ArticleInput {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  category: string;
  tags: string[];
  author: string;
  authorImage: string;
  status: 'draft' | 'published';
  isFeatured: boolean;
  /** yyyy-mm-dd (اختياري — الافتراضي لحظة النشر) */
  publishedAt?: string | null;
  metaDescription: string;
}

type Lean = ArticleData & { _id: unknown };

function toListItem(d: Lean): ArticleListItem {
  return {
    _id: String(d._id),
    title: d.title,
    slug: d.slug,
    excerpt: d.excerpt ?? '',
    coverImage: d.coverImage ?? '',
    category: d.category ?? 'عام',
    tags: d.tags ?? [],
    author: d.author ?? '',
    authorImage: d.authorImage ?? '',
    status: d.status,
    isFeatured: !!d.isFeatured,
    publishedAt: d.publishedAt ? new Date(d.publishedAt).toISOString() : null,
    readingMinutes: d.readingMinutes ?? 1,
    views: d.views ?? 0,
    createdAt: new Date(d.createdAt).toISOString(),
    updatedAt: new Date(d.updatedAt).toISOString(),
  };
}

function toFull(d: Lean): ArticleFull {
  return { ...toListItem(d), content: d.content ?? '', metaDescription: d.metaDescription ?? '' };
}

const LIST_FIELDS = '-content -metaDescription';

function revalidateArticles(slug?: string) {
  revalidatePath('/articles');
  if (slug) revalidatePath(`/articles/${slug}`);
}

// ─── عام: قراءة المقالات المنشورة ───────────────────────────

export async function getPublishedArticles(): Promise<ArticleListItem[]> {
  try {
    await connectToDatabase();
    const docs = await Article.find({ status: 'published', publishedAt: { $lte: new Date() } })
      .select(LIST_FIELDS)
      .sort({ publishedAt: -1 })
      .limit(300)
      .lean<Lean[]>();
    return docs.map(toListItem);
  } catch (err) {
    console.error('[getPublishedArticles] Error:', err);
    return [];
  }
}

export async function getPublishedArticleBySlug(
  slug: string
): Promise<{ article: ArticleFull; related: ArticleListItem[] } | null> {
  try {
    await connectToDatabase();
    const doc = await Article.findOne({ slug, status: 'published', publishedAt: { $lte: new Date() } }).lean<Lean | null>();
    if (!doc) return null;

    const sameCategory = await Article.find({
      status: 'published',
      publishedAt: { $lte: new Date() },
      _id: { $ne: doc._id },
      category: doc.category,
    })
      .select(LIST_FIELDS)
      .sort({ publishedAt: -1 })
      .limit(3)
      .lean<Lean[]>();

    let related = sameCategory;
    if (related.length < 3) {
      const more = await Article.find({
        status: 'published',
        publishedAt: { $lte: new Date() },
        _id: { $nin: [doc._id, ...related.map((r) => r._id)] },
      })
        .select(LIST_FIELDS)
        .sort({ publishedAt: -1 })
        .limit(3 - related.length)
        .lean<Lean[]>();
      related = [...related, ...more];
    }

    return { article: toFull(doc), related: related.map(toListItem) };
  } catch (err) {
    console.error('[getPublishedArticleBySlug] Error:', err);
    return null;
  }
}

/** يُنادى مرة واحدة لكل زائر/جلسة من المتصفح (الصفحة نفسها مخزنة مؤقتًا) */
export async function trackArticleView(slug: string): Promise<void> {
  try {
    await connectToDatabase();
    await Article.updateOne({ slug, status: 'published' }, { $inc: { views: 1 } });
  } catch {
    /* تجاهل */
  }
}

// ─── مدير: القراءة ──────────────────────────────────────────

export async function getAdminArticles(): Promise<ArticleListItem[]> {
  if (!(await isCurrentUserAdmin())) return [];
  try {
    await connectToDatabase();
    const docs = await Article.find().select(LIST_FIELDS).sort({ updatedAt: -1 }).lean<Lean[]>();
    return docs.map(toListItem);
  } catch (err) {
    console.error('[getAdminArticles] Error:', err);
    return [];
  }
}

export async function getAdminArticle(id: string): Promise<ArticleFull | null> {
  if (!(await isCurrentUserAdmin())) return null;
  try {
    await connectToDatabase();
    const doc = await Article.findById(id).lean<Lean | null>();
    return doc ? toFull(doc) : null;
  } catch (err) {
    console.error('[getAdminArticle] Error:', err);
    return null;
  }
}

// ─── مدير: الكتابة ──────────────────────────────────────────

type Result = { success: boolean; error?: string; id?: string; slug?: string };

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let n = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const clash = await Article.findOne({ slug }).select('_id').lean<{ _id: unknown } | null>();
    if (!clash || (excludeId && String(clash._id) === excludeId)) return slug;
    slug = `${base}-${n++}`;
  }
}

function cleanTags(tags: string[]): string[] {
  return Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean))).slice(0, 12);
}

/** إنشاء (id = null) أو تعديل مقال */
export async function saveArticle(id: string | null, data: ArticleInput): Promise<Result> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  const title = data.title.trim();
  if (!title) return { success: false, error: 'عنوان المقال مطلوب' };
  if (data.status === 'published') {
    if (!data.content.trim()) return { success: false, error: 'لا يمكن نشر مقال بدون محتوى' };
    if (!data.excerpt.trim()) return { success: false, error: 'أضف ملخصًا قصيرًا قبل النشر' };
  }

  const baseSlug = slugify(data.slug || title) || `article-${Date.now()}`;

  try {
    await connectToDatabase();
    const slug = await uniqueSlug(baseSlug, id ?? undefined);

    const existing = id ? await Article.findById(id).select('status publishedAt slug').lean<{ status: string; publishedAt?: Date | null; slug: string } | null>() : null;
    if (id && !existing) return { success: false, error: 'المقال غير موجود' };

    let publishedAt: Date | null = existing?.publishedAt ?? null;
    if (data.status === 'published') {
      if (data.publishedAt) publishedAt = new Date(data.publishedAt);
      else if (!publishedAt) publishedAt = new Date();
    }

    const payload = {
      title,
      slug,
      excerpt: data.excerpt.trim().slice(0, 400),
      content: data.content,
      coverImage: data.coverImage.trim(),
      category: data.category.trim() || 'عام',
      tags: cleanTags(data.tags),
      author: data.author.trim() || 'أبو سفيان',
      authorImage: (data.authorImage ?? '').trim(),
      status: data.status,
      isFeatured: data.status === 'published' ? data.isFeatured : false,
      publishedAt,
      readingMinutes: estimateReadingMinutes(data.content),
      metaDescription: data.metaDescription.trim().slice(0, 300),
    };

    let savedId = id;
    if (id) {
      await Article.updateOne({ _id: id }, { $set: payload });
    } else {
      const doc = await Article.create(payload);
      savedId = String(doc._id);
    }

    revalidateArticles(slug);
    if (existing && existing.slug !== slug) revalidateArticles(existing.slug);
    return { success: true, id: savedId ?? undefined, slug };
  } catch (err) {
    console.error('[saveArticle] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حفظ المقال' };
  }
}

export async function setArticleStatus(id: string, status: 'draft' | 'published'): Promise<Result> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };
  try {
    await connectToDatabase();
    const doc = await Article.findById(id);
    if (!doc) return { success: false, error: 'المقال غير موجود' };
    if (status === 'published' && (!doc.content?.trim() || !doc.excerpt?.trim())) {
      return { success: false, error: 'أكمل الملخص والمحتوى أولًا قبل النشر' };
    }
    doc.status = status;
    if (status === 'published' && !doc.publishedAt) doc.publishedAt = new Date();
    if (status === 'draft') doc.isFeatured = false;
    await doc.save();
    revalidateArticles(doc.slug);
    return { success: true };
  } catch (err) {
    console.error('[setArticleStatus] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تغيير الحالة' };
  }
}

/** مقال واحد فقط مميز في الصفحة الرئيسية للمقالات */
export async function setArticleFeatured(id: string, featured: boolean): Promise<Result> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };
  try {
    await connectToDatabase();
    const doc = await Article.findById(id);
    if (!doc) return { success: false, error: 'المقال غير موجود' };
    if (featured && doc.status !== 'published') {
      return { success: false, error: 'انشر المقال أولًا ثم ميّزه' };
    }
    if (featured) await Article.updateMany({ _id: { $ne: id } }, { $set: { isFeatured: false } });
    doc.isFeatured = featured;
    await doc.save();
    revalidateArticles(doc.slug);
    return { success: true };
  } catch (err) {
    console.error('[setArticleFeatured] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء التمييز' };
  }
}

export async function duplicateArticle(id: string): Promise<Result> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };
  try {
    await connectToDatabase();
    const src = await Article.findById(id).lean<Lean | null>();
    if (!src) return { success: false, error: 'المقال غير موجود' };
    const slug = await uniqueSlug(`${src.slug}-copy`);
    const doc = await Article.create({
      title: `${src.title} (نسخة)`,
      slug,
      excerpt: src.excerpt,
      content: src.content,
      coverImage: src.coverImage,
      category: src.category,
      tags: src.tags,
      author: src.author,
      authorImage: src.authorImage ?? '',
      status: 'draft',
      isFeatured: false,
      publishedAt: null,
      readingMinutes: src.readingMinutes,
      metaDescription: src.metaDescription,
    });
    revalidateArticles();
    return { success: true, id: String(doc._id) };
  } catch (err) {
    console.error('[duplicateArticle] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء النسخ' };
  }
}

export async function deleteArticle(id: string): Promise<Result> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };
  try {
    await connectToDatabase();
    const doc = await Article.findByIdAndDelete(id).select('slug').lean<{ slug: string } | null>();
    if (!doc) return { success: false, error: 'المقال غير موجود' };
    revalidateArticles(doc.slug);
    return { success: true };
  } catch (err) {
    console.error('[deleteArticle] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء الحذف' };
  }
}
