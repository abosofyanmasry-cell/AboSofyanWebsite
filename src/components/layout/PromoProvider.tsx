// ============================================================
// PromoProvider — حالة الخصم الموسمي (الجمعة البيضاء وغيرها)
// - يحسب هل الخصم فعّال الآن اعتمادًا على وقت البداية/النهاية الفعلي
// - يضبط setTimeout عند حدود البداية/النهاية بالضبط (بدون إعادة رسم كل ثانية)
// - يضيف data-promo على <html> فيُزاح الهيدر والمحتوى تلقائيًا عبر --promo-h
// ============================================================

'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { applyPercentToPricing, normalizePromoPercent } from '@/lib/promo-pricing';
import { isVisitorUSD } from '@/lib/visitor-currency-client';

export interface PromoConfig {
  enabled: boolean;
  name: string;
  color: string;
  startAt: string;
  endAt: string;
  /** نسبة الخصم المئوية المطبّقة على الدورات المختارة */
  discountPercent?: number;
  /** معرّفات الدورات المشمولة بالخصم */
  courseIds?: string[];
}

export interface PromoState {
  /** الخصم فعّال الآن (مفعّل + داخل الفترة) */
  active: boolean;
  name: string;
  /** لون خلفية الشارة (hex صالح دائمًا) */
  color: string;
  /** لون نص مقروء فوق اللون المختار */
  textColor: string;
  /** وقت النهاية بالمللي ثانية (UTC epoch) */
  endMs: number;
  /** نسبة الخصم المئوية (0 عند عدم فعالية الخصم) */
  discountPercent: number;
  /** معرّفات الدورات المشمولة بالخصم (فارغة عند عدم فعالية الخصم) */
  courseIds: string[];
  /** هل الخصم الموسمي فعّال الآن ومطبّق على هذه الدورة؟ */
  appliesTo: (courseId: string) => boolean;
  /**
   * يُرجع نسخة من العنصر (دورة أو عنصر سلة) بسعره بعد الخصم الموسمي إن كان
   * فعّالًا ومشمولًا به، وإلا يُرجعه كما هو. `courseId` هو معرّف الدورة.
   */
  applyToPrice: <T extends { price: number; originalPrice?: number }>(courseId: string, item: T) => T;
}

export const DEFAULT_PROMO_COLOR = '#5B4399';
const HEX_RE = /^#[0-9a-f]{6}$/i;
// أقصى تأخير مسموح به لـ setTimeout (~24.8 يوم)
const MAX_TIMEOUT = 2_147_483_647;

export function safePromoColor(color?: string): string {
  const c = (color || '').trim();
  return HEX_RE.test(c) ? c : DEFAULT_PROMO_COLOR;
}

/** أبيض أو أسود حسب سطوع اللون المختار لضمان وضوح النص */
export function readableTextOn(hex: string): string {
  const c = safePromoColor(hex).slice(1);
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#111827' : '#FFFFFF';
}

const INACTIVE: PromoState = {
  active: false,
  name: '',
  color: DEFAULT_PROMO_COLOR,
  textColor: '#FFFFFF',
  endMs: 0,
  discountPercent: 0,
  courseIds: [],
  appliesTo: () => false,
  applyToPrice: (_courseId, item) => item,
};

const PromoContext = createContext<PromoState>(INACTIVE);

export function usePromo(): PromoState {
  return useContext(PromoContext);
}

export function PromoProvider({
  promo: promoEg,
  promoIntl,
  children,
}: {
  /** عرض المصريين (يظهر للمصريين فقط) */
  promo?: PromoConfig | null;
  /** عرض الأجانب (يظهر لغير المصريين فقط — على سعر الدولار) */
  promoIntl?: PromoConfig | null;
  children: React.ReactNode;
}) {
  // عملة الزائر تُقرأ من الكوكي في المتصفح فقط (يبدأ false لتفادي اختلاف الهيدريشن)
  const [intl, setIntl] = useState(false);
  useEffect(() => {
    setIntl(isVisitorUSD());
  }, []);
  // كل زائر يرى عرضه فقط: المصري ← promo، الأجنبي ← promoIntl
  const promo = intl ? promoIntl : promoEg;

  const enabled = !!promo?.enabled;
  const name = (promo?.name || '').trim();
  const color = safePromoColor(promo?.color);
  const startMs = promo?.startAt ? Date.parse(promo.startAt) : -Infinity;
  const endMs = promo?.endAt ? Date.parse(promo.endAt) : NaN;
  const valid = enabled && !!name && !Number.isNaN(endMs) && !Number.isNaN(startMs);
  const discountPercent = normalizePromoPercent(promo?.discountPercent);
  // مفتاح نصي ثابت حتى لا يُعاد بناء القيمة مع كل رسم عندما تتغير مرجعية المصفوفة فقط
  const courseIdsKey = (promo?.courseIds ?? []).join(',');

  // يبدأ false دائمًا لتفادي اختلاف الهيدريشن (الوقت والعملة يُحسبان في المتصفح فقط)
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!valid) {
      setActive(false);
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const evaluate = () => {
      if (timer) clearTimeout(timer);
      const now = Date.now();
      setActive(now >= startMs && now < endMs);

      // أقرب حدّ قادم: البداية (إن لم تبدأ) أو النهاية
      const next = now < startMs ? startMs : now < endMs ? endMs : null;
      if (next === null) return;
      timer = setTimeout(evaluate, Math.min(Math.max(next - now, 0) + 30, MAX_TIMEOUT));
    };

    evaluate();

    // بعد عودة التبويب/الهاتف من السكون قد تتأخر المؤقتات — نعيد الحساب فورًا
    const onVisible = () => {
      if (document.visibilityState === 'visible') evaluate();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [valid, startMs, endMs]);

  // data-promo على <html> يفعّل --promo-h (انظر globals.css)
  useEffect(() => {
    const root = document.documentElement;
    if (active) root.setAttribute('data-promo', '');
    else root.removeAttribute('data-promo');
    return () => root.removeAttribute('data-promo');
  }, [active]);

  const value = useMemo<PromoState>(() => {
    if (!valid) return INACTIVE;
    const ids = new Set(courseIdsKey ? courseIdsKey.split(',') : []);
    const appliesTo = (courseId: string) => active && discountPercent > 0 && ids.has(String(courseId));
    return {
      active,
      name,
      color,
      textColor: readableTextOn(color),
      endMs,
      discountPercent: active ? discountPercent : 0,
      courseIds: active ? Array.from(ids) : [],
      appliesTo,
      applyToPrice: (courseId, item) =>
        appliesTo(courseId) ? applyPercentToPricing(item, discountPercent) : item,
    };
  }, [valid, active, name, color, endMs, discountPercent, courseIdsKey]);

  return <PromoContext.Provider value={value}>{children}</PromoContext.Provider>;
}
