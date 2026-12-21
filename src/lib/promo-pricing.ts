// ============================================================
// promo-pricing — منطق تسعير الخصم الموسمي (نسبة مئوية على دورات مختارة)
// دوال نقية بلا اعتماد على React أو الخادم، فيستخدمها:
//   • PromoProvider (العرض في المتصفح حسب وقت الزائر)
//   • startWalletCheckout (الحساب الفعلي على الخادم — المرجع الوحيد للسعر المدفوع)
// ============================================================

export interface PromoPricingConfig {
  enabled?: boolean;
  startAt?: string;
  endAt?: string;
  /** نسبة الخصم المئوية (1–99) */
  discountPercent?: number;
  /** معرّفات الدورات المشمولة بالخصم */
  courseIds?: string[];
}

export const MAX_PROMO_PERCENT = 99;

/** يحوّل أي قيمة إلى نسبة صحيحة صالحة بين 0 و99 (0 = بدون خصم) */
export function normalizePromoPercent(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(MAX_PROMO_PERCENT, Math.round(n * 100) / 100);
}

/** هل الخصم مفعّل وداخل فترته الزمنية في اللحظة المحددة؟ */
export function isPromoLiveAt(promo: PromoPricingConfig | null | undefined, nowMs: number): boolean {
  if (!promo?.enabled) return false;
  const endMs = promo.endAt ? Date.parse(promo.endAt) : NaN;
  const startMs = promo.startAt ? Date.parse(promo.startAt) : -Infinity;
  if (Number.isNaN(endMs) || Number.isNaN(startMs)) return false;
  return nowMs >= startMs && nowMs < endMs;
}

/** هل هذه الدورة ضمن الدورات المختارة للخصم (بغضّ النظر عن الوقت)؟ */
export function promoIncludesCourse(promo: PromoPricingConfig | null | undefined, courseId: string): boolean {
  if (!promo || normalizePromoPercent(promo.discountPercent) <= 0) return false;
  return Array.isArray(promo.courseIds) && promo.courseIds.includes(String(courseId));
}

/**
 * السعر بعد تطبيق النسبة، مقرّبًا لأقرب رقم صحيح — لأن الأسعار تُعرض بدون كسور،
 * فيتطابق المعروض في الموقع مع المبلغ المحصَّل فعليًا.
 */
export function priceAfterPercent(price: number, percent: number): number {
  const p = normalizePromoPercent(percent);
  if (p <= 0) return price;
  return Math.max(1, Math.round((price * (100 - p)) / 100));
}

/**
 * يطبّق نسبة الخصم على عنصر له price/originalPrice ويُرجع نسخة جديدة:
 *  - price         = السعر بعد الخصم الموسمي
 *  - originalPrice = أعلى سعر «قبل الخصم» معروف (السعر الأصلي القديم إن وُجد وإلا السعر الحالي)
 */
export function applyPercentToPricing<T extends { price: number; originalPrice?: number }>(
  item: T,
  percent: number
): T {
  const p = normalizePromoPercent(percent);
  if (p <= 0 || !(item.price > 0)) return item;
  const before = item.originalPrice && item.originalPrice > item.price ? item.originalPrice : item.price;
  return { ...item, price: priceAfterPercent(item.price, p), originalPrice: before };
}
