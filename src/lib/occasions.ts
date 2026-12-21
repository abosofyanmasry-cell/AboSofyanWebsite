// ============================================================
// occasions — مناسبات الموقع (رمضان / عيد الفطر / عيد الأضحى)
// طبقة زخرفية خفيفة فوق الثيم الأساسي، تُفعَّل يدويًا من «محتوى الموقع» بتاريخ بداية ونهاية
// (لا نعتمد التقويم الهجري التلقائي لأن بداية الشهر والعيد تختلف حسب رؤية الهلال).
// ============================================================

export type OccasionType = 'ramadan' | 'eid-fitr' | 'eid-adha';

export interface OccasionConfig {
  enabled?: boolean;
  type?: string;
  startAt?: string;
  endAt?: string;
}

export interface OccasionMeta {
  id: OccasionType;
  label: string;
  /** عبارة التهنئة التي تظهر في الهيرو */
  greeting: string;
}

export const OCCASIONS: Record<OccasionType, OccasionMeta> = {
  ramadan: { id: 'ramadan', label: 'رمضان', greeting: 'رمضان كريم' },
  'eid-fitr': { id: 'eid-fitr', label: 'عيد الفطر', greeting: 'عيد فطر مبارك — كل عام وأنتم بخير' },
  'eid-adha': { id: 'eid-adha', label: 'عيد الأضحى', greeting: 'عيد أضحى مبارك — كل عام وأنتم بخير' },
};

export const OCCASION_LIST: OccasionMeta[] = Object.values(OCCASIONS);

export function isOccasionType(v: unknown): v is OccasionType {
  return typeof v === 'string' && v in OCCASIONS;
}

/** هل المناسبة مفعّلة وداخل فترتها في اللحظة المحددة؟ (تاريخ البداية اختياري، النهاية مطلوبة) */
export function isOccasionLiveAt(cfg: OccasionConfig | null | undefined, nowMs: number): boolean {
  if (!cfg?.enabled || !isOccasionType(cfg.type)) return false;
  const endMs = cfg.endAt ? Date.parse(cfg.endAt) : NaN;
  const startMs = cfg.startAt ? Date.parse(cfg.startAt) : -Infinity;
  if (Number.isNaN(endMs) || Number.isNaN(startMs)) return false;
  return nowMs >= startMs && nowMs < endMs;
}
