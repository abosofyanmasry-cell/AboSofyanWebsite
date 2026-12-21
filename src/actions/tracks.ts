'use server';

import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { Track, ITrack } from '@/models/Track';
import { Course } from '@/models/Course';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { priceAfterPercent, normalizePromoPercent } from '@/lib/promo-pricing';
import { parseMinutes } from '@/lib/track-utils';

export interface TrackType {
  _id: string;
  title: string;
  slug: string;
  description: string;
  image: string;
  level: string;
  courseSlugs: string[];
  coursesCount: number;
  /** السعر الأساسي (قبل الخصم) */
  price: number;
  priceUSD?: number;
  discountPercent: number;
  /** ISO string أو '' */
  discountEndsAt: string;
  /** السعر النهائي بعد الخصم الفعّال (للعرض) */
  finalPrice: number;
  finalPriceUSD?: number;
  /** هل الخصم فعّال الآن؟ */
  discountActive: boolean;
  outcomes: string[];
  isFeatured: boolean;
  isPublished: boolean;
  order: number;
  updatedAt: string;
}

/** مسار + إحصاءات دوراته (للبطاقة العامة) */
export interface TrackCardType extends TrackType {
  /** عدد الدورات الموجودة فعلًا (الدورات المحذوفة لا تُحتسب) */
  coursesCount: number;
  totalLessons: number;
  totalMinutes: number;
  /** مجموع أسعار الدورات منفصلة بالجنيه */
  coursesValue: number;
  /** مجموع أسعار الدورات منفصلة بالدولار (0 لو إحداها بلا سعر دولار) */
  coursesValueUSD: number;
  /** معاينة مسار الدورات بالترتيب */
  route: { slug: string; title: string }[];
}

export interface TrackInput {
  title: string;
  slug: string;
  description: string;
  image: string;
  level: string;
  courseSlugs: string[];
  price?: number;
  priceUSD?: number;
  discountPercent?: number;
  /** yyyy-mm-dd أو ISO أو '' */
  discountEndsAt?: string;
  outcomes?: string[];
  isFeatured?: boolean;
  isPublished: boolean;
  order?: number;
}

function toTrackType(doc: ITrack): TrackType {
  const price = Math.max(0, Number(doc.price) || 0);
  const priceUSD = doc.priceUSD && doc.priceUSD > 0 ? doc.priceUSD : undefined;
  const percent = normalizePromoPercent(doc.discountPercent);
  const endsAt = doc.discountEndsAt ? new Date(doc.discountEndsAt) : null;
  const notExpired = !endsAt || endsAt.getTime() > Date.now();
  const discountActive = percent > 0 && price > 0 && notExpired;
  return {
    _id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    description: doc.description ?? '',
    image: doc.image ?? '',
    level: doc.level ?? '',
    courseSlugs: doc.courseSlugs ?? [],
    coursesCount: (doc.courseSlugs ?? []).length,
    price,
    priceUSD,
    discountPercent: percent,
    discountEndsAt: endsAt ? endsAt.toISOString() : '',
    finalPrice: discountActive ? priceAfterPercent(price, percent) : price,
    finalPriceUSD: priceUSD ? (discountActive ? priceAfterPercent(priceUSD, percent) : priceUSD) : undefined,
    discountActive,
    outcomes: (doc.outcomes ?? []).filter(Boolean),
    isFeatured: doc.isFeatured === true,
    isPublished: doc.isPublished !== false,
    order: doc.order ?? 0,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : '',
  };
}

/** ينظّف قائمة النقاط/الـ slugs: يقصّ المسافات ويحذف الفارغ والمكرر */
function cleanList(list: unknown, max = 50): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const raw of list) {
    const v = String(raw ?? '').trim();
    if (v && !out.includes(v)) out.push(v);
    if (out.length >= max) break;
  }
  return out;
}

/** slug آمن للروابط: يحافظ على الحروف العربية ويستبدل المسافات بشرطة */
function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** ينظّف حقول السعر والخصم القادمة من النموذج */
function sanitizePricing<T extends Partial<TrackInput>>(data: T) {
  const out: Record<string, unknown> = {};
  if (data.price !== undefined) out.price = Math.max(0, Number(data.price) || 0);
  if (data.priceUSD !== undefined) out.priceUSD = Math.max(0, Number(data.priceUSD) || 0);
  if (data.discountPercent !== undefined) out.discountPercent = normalizePromoPercent(data.discountPercent);
  if (data.discountEndsAt !== undefined) {
    const d = data.discountEndsAt ? new Date(data.discountEndsAt) : null;
    out.discountEndsAt = d && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (data.courseSlugs !== undefined) out.courseSlugs = cleanList(data.courseSlugs, 200);
  if (data.outcomes !== undefined) out.outcomes = cleanList(data.outcomes, 20);
  if (data.isFeatured !== undefined) out.isFeatured = data.isFeatured === true;
  return out;
}

function revalidateTracks(slug?: string) {
  revalidatePath('/tracks');
  if (slug) revalidatePath(`/tracks/${slug}`);
}

interface CourseLite {
  slug: string;
  title: string;
  price: number;
  priceUSD?: number;
  duration?: string;
  lessons: number;
}

/** يجلب بيانات خفيفة للدورات المذكورة في المسارات (استعلام واحد لكل المسارات) */
async function loadCourseLite(slugs: string[]): Promise<Map<string, CourseLite>> {
  if (slugs.length === 0) return new Map();
  const rows = await Course.aggregate<CourseLite>([
    { $match: { slug: { $in: slugs } } },
    {
      $project: {
        _id: 0,
        slug: 1,
        title: 1,
        price: 1,
        priceUSD: 1,
        duration: 1,
        lessons: {
          $sum: { $map: { input: { $ifNull: ['$curriculum', []] }, as: 's', in: { $size: { $ifNull: ['$$s.lessons', []] } } } },
        },
      },
    },
  ]);
  return new Map(rows.map((r) => [r.slug, r]));
}

function withCourseStats(track: TrackType, bySlug: Map<string, CourseLite>): TrackCardType {
  const found = track.courseSlugs.map((s) => bySlug.get(s)).filter((c): c is CourseLite => !!c);
  return {
    ...track,
    coursesCount: found.length,
    totalLessons: found.reduce((n, c) => n + (c.lessons || 0), 0),
    totalMinutes: found.reduce((n, c) => n + parseMinutes(c.duration), 0),
    coursesValue: found.reduce((n, c) => n + (Number(c.price) || 0), 0),
    coursesValueUSD: found.length > 0 && found.every((c) => (c.priceUSD ?? 0) > 0) ? found.reduce((n, c) => n + (c.priceUSD ?? 0), 0) : 0,
    route: found.map((c) => ({ slug: c.slug, title: c.title })),
  };
}

/** للصفحة العامة: المسارات المنشورة فقط (مع إحصاءات الدورات) */
export async function getPublishedTracks(): Promise<TrackCardType[]> {
  try {
    await connectToDatabase();
    const docs = await Track.find({ isPublished: true }).sort({ order: 1, createdAt: 1 }).lean<ITrack[]>();
    const base = docs.map((d) => toTrackType(d as unknown as ITrack));
    const bySlug = await loadCourseLite(Array.from(new Set(base.flatMap((t) => t.courseSlugs))));
    const list = base.map((t) => withCourseStats(t, bySlug));
    // المميّزة أولًا مع الحفاظ على ترتيب المدير داخل كل مجموعة
    return [...list.filter((t) => t.isFeatured), ...list.filter((t) => !t.isFeatured)];
  } catch (err) {
    console.error('[getPublishedTracks] Error:', err);
    return [];
  }
}

export async function getTrackBySlug(slug: string): Promise<TrackCardType | null> {
  try {
    await connectToDatabase();
    const decoded = decodeURIComponent(slug);
    const doc = await Track.findOne({ slug: decoded, isPublished: true }).lean<ITrack>();
    if (!doc) return null;
    const track = toTrackType(doc as unknown as ITrack);
    return withCourseStats(track, await loadCourseLite(track.courseSlugs));
  } catch (err) {
    console.error('[getTrackBySlug] Error:', err);
    return null;
  }
}

/** للوحة المدير: كل المسارات (منشورة ومسودات) */
export async function getAllTracksForAdmin(): Promise<TrackType[]> {
  if (!(await isCurrentUserAdmin())) return [];
  try {
    await connectToDatabase();
    const docs = await Track.find().sort({ order: 1, createdAt: 1 }).lean<ITrack[]>();
    return docs.map((d) => toTrackType(d as unknown as ITrack));
  } catch (err) {
    console.error('[getAllTracksForAdmin] Error:', err);
    return [];
  }
}

export async function createTrack(data: TrackInput) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  const title = data.title.trim();
  const slug = normalizeSlug(data.slug || data.title);
  if (!title) return { success: false, error: 'عنوان المسار مطلوب' };
  if (!slug) return { success: false, error: 'الرابط (slug) غير صالح' };

  try {
    await connectToDatabase();
    if (await Track.exists({ slug })) return { success: false, error: 'يوجد مسار آخر بنفس الرابط' };
    const count = await Track.countDocuments();
    const doc = await Track.create({ ...data, ...sanitizePricing(data), title, slug, order: data.order ?? count });
    revalidateTracks(slug);
    return { success: true, track: toTrackType(doc.toObject() as unknown as ITrack) };
  } catch (err) {
    console.error('[createTrack] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إنشاء المسار' };
  }
}

export async function updateTrack(id: string, data: Partial<TrackInput>) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const patch: Record<string, any> = { ...data, ...sanitizePricing(data) };
    if (patch.title !== undefined) patch.title = String(patch.title).trim();
    if (patch.slug !== undefined) {
      patch.slug = normalizeSlug(String(patch.slug));
      if (!patch.slug) return { success: false, error: 'الرابط (slug) غير صالح' };
      if (await Track.exists({ slug: patch.slug, _id: { $ne: id } })) {
        return { success: false, error: 'يوجد مسار آخر بنفس الرابط' };
      }
    }
    const updated = await Track.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean<ITrack>();
    if (!updated) return { success: false, error: 'المسار غير موجود' };
    revalidateTracks((updated as unknown as ITrack).slug);
    return { success: true, track: toTrackType(updated as unknown as ITrack) };
  } catch (err) {
    console.error('[updateTrack] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث المسار' };
  }
}

export async function deleteTrack(id: string) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const doc = await Track.findByIdAndDelete(id).lean<ITrack>();
    revalidateTracks(doc ? (doc as unknown as ITrack).slug : undefined);
    return { success: true };
  } catch (err) {
    console.error('[deleteTrack] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف المسار' };
  }
}

/** تبديل ترتيب مسارين (تحريك لأعلى/أسفل) */
export async function moveTrack(id: string, direction: 'up' | 'down') {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const docs = await Track.find().sort({ order: 1, createdAt: 1 }).select('_id').lean<{ _id: unknown }[]>();
    const ids = docs.map((d) => String(d._id));
    const i = ids.indexOf(id);
    const j = direction === 'up' ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= ids.length) return { success: true };
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await Track.bulkWrite(ids.map((tid, order) => ({ updateOne: { filter: { _id: tid }, update: { $set: { order } } } })));
    revalidateTracks();
    return { success: true };
  } catch (err) {
    console.error('[moveTrack] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إعادة الترتيب' };
  }
}

/** نسخ مسار (يُنشأ كمسودة بعنوان ورابط جديدين) */
export async function duplicateTrack(id: string) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const src = await Track.findById(id).lean<ITrack>();
    if (!src) return { success: false, error: 'المسار غير موجود' };
    const source = src as unknown as ITrack;

    let slug = `${source.slug}-copy`;
    for (let n = 2; await Track.exists({ slug }); n++) slug = `${source.slug}-copy-${n}`;

    const count = await Track.countDocuments();
    const doc = await Track.create({
      title: `${source.title} (نسخة)`,
      slug,
      description: source.description,
      image: source.image,
      level: source.level,
      courseSlugs: source.courseSlugs,
      outcomes: source.outcomes ?? [],
      price: source.price,
      priceUSD: source.priceUSD,
      discountPercent: source.discountPercent,
      discountEndsAt: source.discountEndsAt ?? null,
      isFeatured: false,
      isPublished: false,
      order: count,
    });
    revalidateTracks();
    return { success: true, track: toTrackType(doc.toObject() as unknown as ITrack) };
  } catch (err) {
    console.error('[duplicateTrack] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء نسخ المسار' };
  }
}

/** نشر/إخفاء عدة مسارات دفعة واحدة */
export async function setTracksPublished(ids: string[], isPublished: boolean) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };
  if (!ids.length) return { success: true };

  try {
    await connectToDatabase();
    await Track.updateMany({ _id: { $in: ids } }, { $set: { isPublished } });
    revalidateTracks();
    return { success: true };
  } catch (err) {
    console.error('[setTracksPublished] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث حالة المسارات' };
  }
}

/** حذف عدة مسارات دفعة واحدة (الدورات نفسها لا تتأثر) */
export async function deleteTracks(ids: string[]) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };
  if (!ids.length) return { success: true };

  try {
    await connectToDatabase();
    await Track.deleteMany({ _id: { $in: ids } });
    revalidateTracks();
    return { success: true };
  } catch (err) {
    console.error('[deleteTracks] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف المسارات' };
  }
}

/** تثبيت/إلغاء تمييز مسار */
export async function setTrackFeatured(id: string, isFeatured: boolean) {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const updated = await Track.findByIdAndUpdate(id, { $set: { isFeatured } }, { new: true }).lean<ITrack>();
    if (!updated) return { success: false, error: 'المسار غير موجود' };
    revalidateTracks((updated as unknown as ITrack).slug);
    return { success: true };
  } catch (err) {
    console.error('[setTrackFeatured] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث المسار' };
  }
}
