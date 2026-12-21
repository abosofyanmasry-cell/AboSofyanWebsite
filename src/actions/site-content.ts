'use server';

import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { SiteContent, ISiteContent } from '@/models/SiteContent';
import { auth } from '@/lib/auth';
import { DEFAULT_SITE_CONTENT, type SiteContentData } from '@/lib/site-content-defaults';
import { MAX_PROMO_PERCENT, normalizePromoPercent } from '@/lib/promo-pricing';
import { isOccasionType } from '@/lib/occasions';

function deepMerge<T>(defaults: T, override: Partial<T> | undefined): T {
  if (!override) return defaults;
  const result: any = { ...defaults };
  for (const key in defaults) {
    const overrideVal = (override as any)[key];
    if (overrideVal && typeof overrideVal === 'object' && !Array.isArray(overrideVal)) {
      result[key] = deepMerge((defaults as any)[key], overrideVal);
    } else if (overrideVal !== undefined && overrideVal !== '') {
      result[key] = overrideVal;
    }
  }
  return result;
}

// الكاش: محتوى الموقع نادراً ما يتغيّر، فنقرأه من MongoDB مرة واحدة ونعيد استخدامه
// بدل ضرب القاعدة في كل زيارة (layout + الصفحة + الودجت). يُبطَل فورًا عند حفظ المدير
// عبر revalidateTag('site-content')، وبحد أقصى 5 دقائق كشبكة أمان.
const fetchSiteContentCached = unstable_cache(
  async (): Promise<SiteContentData> => {
    await connectToDatabase();
    const doc = await SiteContent.findOne({ key: 'main' }).lean<ISiteContent | null>();
    const merged = doc
      ? deepMerge(DEFAULT_SITE_CONTENT, doc as unknown as Partial<SiteContentData>)
      : DEFAULT_SITE_CONTENT;
    // نحوّلها لكائن بسيط (ObjectId/Date → نصوص) ليكون آمنًا للتخزين وللتمرير إلى مكوّنات العميل
    return JSON.parse(JSON.stringify(merged)) as SiteContentData;
  },
  ['site-content-main'],
  { tags: ['site-content'], revalidate: 300 }
);

/** يُستخدم في الصفحات العامة لجلب المحتوى الحالي (مع دمج القيم الافتراضية) */
export async function getSiteContent(): Promise<SiteContentData> {
  try {
    return await fetchSiteContentCached();
  } catch (err) {
    // الأخطاء لا تُخزَّن في الكاش (الاستثناء يحدث داخل الدالة المخزّنة)
    console.error('[getSiteContent] Error:', err);
    return DEFAULT_SITE_CONTENT;
  }
}

// ─────────────────────────────────────────────────────────────
// كاش قصير جدًا (20 ثانية) لدور المستخدم حسب الإيميل: فحص الصلاحيات بيتكرر في كل Server Action
// (إشعارات كل 30ث، شارة الدردشة كل 45ث، كل صفحات المدير) وكل مرة كانت تضرب MongoDB.
// الثمن: لو سُحبت صلاحية مدير يستمر مفعولها حتى 20 ثانية كحد أقصى.
// ─────────────────────────────────────────────────────────────
const ROLE_CACHE_TTL_MS = 20_000;
const ROLE_CACHE_MAX = 500;
const roleCache = new Map<string, { role: string | undefined; exp: number }>();

async function getRoleByEmail(email: string): Promise<string | undefined> {
  const now = Date.now();
  const hit = roleCache.get(email);
  if (hit && hit.exp > now) return hit.role;

  const { connectToDatabase } = await import('@/lib/mongodb');
  const { User } = await import('@/models/User');
  await connectToDatabase();
  const user = await User.findOne({ email }).select('role').lean<{ role?: string } | null>();

  if (roleCache.size >= ROLE_CACHE_MAX) {
    const first = roleCache.keys().next().value;
    if (first !== undefined) roleCache.delete(first);
  }
  roleCache.set(email, { role: user?.role, exp: now + ROLE_CACHE_TTL_MS });
  return user?.role;
}

/** التحقق مما إذا كان المستخدم الحالي هو المدير الرئيسي (صاحب ADMIN_EMAIL) فقط */
export async function isCurrentUserOwner(): Promise<boolean> {
  const session = await auth();
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const userEmail = session?.user?.email?.toLowerCase().trim();
  if (!adminEmail || !userEmail) return false;
  return adminEmail === userEmail;
}

/**
 * التحقق مما إذا كان المستخدم الحالي مديرًا (له كامل صلاحيات لوحة التحكم) —
 * يشمل المدير الرئيسي (صاحب ADMIN_EMAIL) وأي مدير إضافي تمت إضافته من قِبل
 * المدير الرئيسي (role: 'manager'). المدراء الإضافيون لهم نفس صلاحيات
 * المدير تمامًا، لكنهم لا يعرفون بوجود المدير الرئيسي ولا بوجود بعضهم البعض.
 */
export async function isCurrentUserAdmin(): Promise<boolean> {
  const session = await auth();
  const userEmail = session?.user?.email?.toLowerCase().trim();
  if (!userEmail) return false;

  const isOwner = await isCurrentUserOwner();
  if (isOwner) return true;

  try {
    return (await getRoleByEmail(userEmail)) === 'manager';
  } catch (err) {
    console.error('[isCurrentUserAdmin] Error:', err);
    return false;
  }
}

/**
 * نسخة مجمّعة من isCurrentUserAdmin + isCurrentUserOwner + isCurrentUserChatTrainer
 * في نداء واحد فقط — بدل 3 server actions منفصلة كانت بتتنادى مع بعض من
 * AdminLayout (كل واحدة بتعمل round-trip لوحدها وبتسبب عدة re-renders
 * متتالية للصفحة أثناء التحميل). بتستخدم نفس الـ session المُحمّلة مرة واحدة.
 */
export async function getAdminAccessInfo(): Promise<{
  isAdmin: boolean;
  isOwner: boolean;
  isChatTrainer: boolean;
}> {
  const session = await auth();
  const userEmail = session?.user?.email?.toLowerCase().trim();
  if (!userEmail) {
    return { isAdmin: false, isOwner: false, isChatTrainer: false };
  }

  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const isOwner = !!adminEmail && adminEmail === userEmail;

  let isAdmin = isOwner;
  if (!isAdmin) {
    try {
      isAdmin = (await getRoleByEmail(userEmail)) === 'manager';
    } catch (err) {
      console.error('[getAdminAccessInfo] isAdmin check error:', err);
    }
  }

  let isChatTrainer = false;
  try {
    const { getActiveChatTrainerEmail } = await import('@/actions/managers');
    const activeEmail = await getActiveChatTrainerEmail();
    isChatTrainer = !!activeEmail && activeEmail === userEmail;
  } catch (err) {
    console.error('[getAdminAccessInfo] isChatTrainer check error:', err);
  }

  return { isAdmin, isOwner, isChatTrainer };
}

/**
 * التحقق مما إذا كان المستخدم الحالي "طاقم إشراف" — أي المدير الرئيسي، أو مدير
 * إضافي (role: 'manager')، أو مشرف تعليقات (role: 'supervisor'). يُستخدم في كل
 * ما يخص تعليقات الدروس: الدخول لكل الدورات، حذف التعليقات، الإعجاب بها،
 * واستقبال إشعاراتها. المشرف — على عكس المدير — ليس له صلاحيات لوحة التحكم
 * الكاملة، فقط صلاحيات التعليقات هذه.
 */
export async function isCurrentUserStaff(): Promise<boolean> {
  const session = await auth();
  const userEmail = session?.user?.email?.toLowerCase().trim();
  if (!userEmail) return false;

  const isAdmin = await isCurrentUserAdmin();
  if (isAdmin) return true;

  try {
    return (await getRoleByEmail(userEmail)) === 'supervisor';
  } catch (err) {
    console.error('[isCurrentUserStaff] Error:', err);
    return false;
  }
}

/** تحديث محتوى الموقع — للمدير الوحيد فقط */
export async function updateSiteContent(data: Partial<SiteContentData>): Promise<{ success: boolean; error?: string }> {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return { success: false, error: 'غير مصرح لك بتعديل محتوى الموقع' };
  }

  // تحقق من بيانات الخصم الموسمي قبل الحفظ (للمصريين `promo` وللأجانب `promoIntl`)
  for (const key of ['promo', 'promoIntl'] as const) {
    if (data[key]) {
      const promo = data[key];
      if (promo.color && !/^#[0-9a-f]{6}$/i.test(promo.color.trim())) {
        return { success: false, error: 'لون شارة الخصم غير صالح (استخدم صيغة مثل #DC2626)' };
      }
      const startMs = promo.startAt ? Date.parse(promo.startAt) : NaN;
      const endMs = promo.endAt ? Date.parse(promo.endAt) : NaN;
      if (promo.enabled) {
        if (!promo.name?.trim()) return { success: false, error: 'اسم المناسبة مطلوب لتفعيل الخصم' };
        if (Number.isNaN(endMs)) return { success: false, error: 'تاريخ ووقت نهاية الخصم مطلوبان لتفعيله' };
        if (!Number.isNaN(startMs) && endMs <= startMs) {
          return { success: false, error: 'وقت نهاية الخصم يجب أن يكون بعد وقت البداية' };
        }
        const percent = normalizePromoPercent(promo.discountPercent);
        if (percent <= 0 || percent > MAX_PROMO_PERCENT) {
          return { success: false, error: `نسبة الخصم يجب أن تكون بين 1 و${MAX_PROMO_PERCENT}%` };
        }
        if (!Array.isArray(promo.courseIds) || promo.courseIds.length === 0) {
          return { success: false, error: 'أضف دورة واحدة على الأقل للخصم الموسمي' };
        }
      }
      // تنظيف القيم قبل الحفظ (نسبة صالحة + معرّفات نصية فريدة)
      promo.discountPercent = normalizePromoPercent(promo.discountPercent);
      promo.courseIds = Array.from(
        new Set((Array.isArray(promo.courseIds) ? promo.courseIds : []).map(String).filter(Boolean))
      );
    }
  }

  // تحقق من بيانات مناسبة الموقع (رمضان / الفطر / الأضحى)
  if (data.occasion?.enabled) {
    const { type, startAt, endAt } = data.occasion;
    if (!isOccasionType(type)) return { success: false, error: 'نوع المناسبة غير صالح' };
    const endMs = endAt ? Date.parse(endAt) : NaN;
    const startMs = startAt ? Date.parse(startAt) : NaN;
    if (Number.isNaN(endMs)) return { success: false, error: 'تاريخ ووقت نهاية المناسبة مطلوبان لتفعيلها' };
    if (!Number.isNaN(startMs) && endMs <= startMs) {
      return { success: false, error: 'وقت نهاية المناسبة يجب أن يكون بعد وقت البداية' };
    }
  }

  try {
    await connectToDatabase();
    await SiteContent.findOneAndUpdate(
      { key: 'main' },
      { $set: data },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    // إبطال الكاش حتى تظهر التعديلات فورًا في كل الصفحات التي تعرض محتوى الموقع
    revalidateTag('site-content');
    revalidatePath('/', 'layout');
    return { success: true };
  } catch (err) {
    console.error('[updateSiteContent] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حفظ المحتوى' };
  }
}
