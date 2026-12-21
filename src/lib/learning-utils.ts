// ============================================================
// أدوات مشتركة لصفحة المشاهدة: تحويل المدد والأوقات + مفاتيح الموضع
// (ملف بدون 'use server' ليُستخدم من الخادم والمتصفح معًا)
// ============================================================

/** يحوّل "15:30" أو "1:02:10" أو "45" إلى ثوانٍ — 0 لو الصيغة غير مفهومة */
export function parseDurationToSeconds(value?: string | null): number {
  if (!value) return 0;
  const parts = value
    .trim()
    .split(':')
    .map((p) => Number(p.replace(/[^\d.]/g, '')));
  if (parts.length === 0 || parts.some((n) => Number.isNaN(n))) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** 125 → "2:05" ، 3725 → "1:02:05" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return `${h > 0 ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
}

/** يقبل "3:45" أو "1:02:10" أو "225" ويعيد ثواني، أو null لو الإدخال غير صالح */
export function parseClockInput(value: string): number | null {
  const v = value.trim();
  if (!v) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(v)) return null;
  const parts = v.split(':').map(Number);
  if (parts.length > 1 && parts.slice(1).some((n) => n > 59)) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** "متبقي 3 ساعات و20 دقيقة" — بصيغة مختصرة بالعربية */
export function formatRemaining(totalSeconds: number): string {
  if (totalSeconds < 45) return 'أقل من دقيقة';
  const mins = Math.max(1, Math.round(totalSeconds / 60));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const hLabel = h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : h >= 3 && h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  const mLabel = m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتان' : m >= 3 && m <= 10 ? `${m} دقائق` : `${m} دقيقة`;
  if (h === 0) return mLabel;
  if (m === 0) return hLabel;
  return `${hLabel} و${mLabel}`;
}

/** مفتاح آمن لتخزين موضع درس داخل Mongo (المفاتيح لا تحتوي . ولا تبدأ بـ $) */
export function positionKey(lessonId: string): string {
  return lessonId.replace(/[.$]/g, '_');
}

/** لا نعتبر الموضع «قابلاً للاستكمال» لو كان في أول 8 ثوانٍ أو في آخر 12 ثانية من الفيديو */
export function isResumable(seconds: number, duration: number): boolean {
  if (!Number.isFinite(seconds) || seconds < 8) return false;
  if (duration > 0 && seconds > duration - 12) return false;
  return true;
}

/** عدد الأيام بصيغة عربية سليمة: يوم واحد / يومان / 5 أيام / 12 يومًا */
export function daysLabel(n: number): string {
  if (n === 1) return 'يوم واحد';
  if (n === 2) return 'يومان';
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يومًا`;
}

/** آخر `count` أيام تنتهي بـ `todayKey` (YYYY-MM-DD) بترتيب زمني تصاعدي */
export function lastDaysKeys(todayKey: string, count: number): string[] {
  const base = new Date(`${todayKey}T00:00:00Z`).getTime();
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    out.push(new Date(base - i * 86400000).toISOString().slice(0, 10));
  }
  return out;
}
