// ============================================================
// أدوات أمان مشتركة (ملف جديد)
//  • safeEqual      : مقارنة نصوص سرّية بزمن ثابت (تمنع timing attacks)
//  • rateLimit      : تحديد معدل الطلبات (في الذاكرة)
//  • getClientIp    : استخراج IP الزائر من الهيدرز
//  • isSafeImageUrl : السماح فقط بروابط صور من مضيفين موثوقين
//
// ملاحظة: rateLimit هنا في ذاكرة الـ instance الواحدة. على Vercel (Serverless)
// كل instance له ذاكرة مستقلة، فهو يخفف الهجمات البسيطة لكنه لا يضمن حدًا
// عالميًا. للحماية الكاملة استبدله بـ Upstash Redis (@upstash/ratelimit)
// بدون تغيير باقي الكود — الواجهة (rateLimit(key, limit, windowMs)) تبقى كما هي.
// ============================================================

import crypto from 'crypto';

/** مقارنة بزمن ثابت — تُحوّل الطرفين إلى SHA-256 لتساوي الأطوال */
export function safeEqual(a: string | null | undefined, b: string | null | undefined): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// ── Rate limiting (fixed window) ───────────────────────────────
interface Bucket {
  count: number;
  resetAt: number;
}
const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;

function sweep(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  buckets.forEach((v, k) => {
    if (v.resetAt <= now) buckets.delete(k);
  });
  // لو لسه ممتلئ (هجوم بمفاتيح كثيرة) نفرّغ الأقدم
  if (buckets.size >= MAX_BUCKETS) {
    const first = buckets.keys().next().value;
    if (first !== undefined) buckets.delete(first);
  }
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  b.count += 1;
  if (b.count > limit) {
    return { ok: false, remaining: 0, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
  }
  return { ok: true, remaining: limit - b.count, retryAfterSec: 0 };
}

/** IP الزائر. على Vercel الهيدر x-real-ip / x-forwarded-for موثوق (يضبطه الـ proxy). */
export function getClientIp(h: Headers): string {
  const real = h.get('x-real-ip');
  if (real) return real.trim().slice(0, 64);
  const xff = h.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim().slice(0, 64);
  return 'unknown';
}

// ── روابط الصور المسموحة (الأفاتار) ────────────────────────────
const ALLOWED_IMAGE_HOSTS = new Set(['res.cloudinary.com', 'lh3.googleusercontent.com']);

export function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string' || url.length > 600) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

/** يتأكد أن النص ObjectId صالح (24 hex) — يمنع حقن كائنات Mongo مثل {$ne: null} */
export function isObjectIdString(v: unknown): v is string {
  return typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
}
