// ============================================================
// track-utils — دوال نقية مشتركة بين صفحات المسارات (عامة + لوحة المدير)
// ============================================================

/** يحوّل نص المدة (مثل «1h 57m» أو «٢ ساعة ١٥ دقيقة») إلى دقائق */
export function parseMinutes(text: string | undefined | null): number {
  if (!text) return 0;
  const t = text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const h = t.match(/(\d+)\s*(?:h|ساع)/i);
  const m = t.match(/(\d+)\s*(?:m|د)/i);
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
}

/** «٢ ساعة» / «٣٠ دقيقة» / «٢ س ١٥ د» */
export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h.toLocaleString('ar-EG')} س ${m.toLocaleString('ar-EG')} د`;
  if (h) return `${h.toLocaleString('ar-EG')} ساعة`;
  return `${m.toLocaleString('ar-EG')} دقيقة`;
}

/** «دورة واحدة» / «دورتان» / «٣ دورات» / «١١ دورة» */
export function coursesLabel(n: number): string {
  if (n === 1) return 'دورة واحدة';
  if (n === 2) return 'دورتان';
  if (n >= 3 && n <= 10) return `${n.toLocaleString('ar-EG')} دورات`;
  return `${n.toLocaleString('ar-EG')} دورة`;
}

/** عدد الأيام المتبقية على انتهاء الخصم (null = لا ينتهي/منتهٍ) */
export function discountDaysLeft(endsAtIso: string, nowMs: number = Date.now()): number | null {
  if (!endsAtIso) return null;
  const end = Date.parse(endsAtIso);
  if (Number.isNaN(end) || end <= nowMs) return null;
  return Math.max(1, Math.ceil((end - nowMs) / 86400000));
}
