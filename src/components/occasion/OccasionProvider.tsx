// ============================================================
// OccasionProvider — حالة مناسبة الموقع (رمضان / الفطر / الأضحى)
// - يحسب فعالية المناسبة في المتصفح حسب وقت البداية/النهاية (setTimeout عند الحدود بالضبط)
// - يضيف data-occasion="<type>" على <html> فتتفعّل أنماط occasions.css
// - يبدأ غير فعّال دائمًا لتفادي اختلاف الهيدريشن
// ============================================================

'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { OCCASIONS, isOccasionType, type OccasionConfig, type OccasionMeta } from '@/lib/occasions';

export interface OccasionState {
  active: boolean;
  meta: OccasionMeta | null;
}

const INACTIVE: OccasionState = { active: false, meta: null };
const OccasionContext = createContext<OccasionState>(INACTIVE);

export function useOccasion(): OccasionState {
  return useContext(OccasionContext);
}

const MAX_TIMEOUT = 2_147_483_647;

export function OccasionProvider({
  occasion,
  children,
}: {
  occasion?: OccasionConfig | null;
  children: React.ReactNode;
}) {
  const enabled = !!occasion?.enabled && isOccasionType(occasion?.type);
  const type = enabled ? (occasion!.type as keyof typeof OCCASIONS) : null;
  const startMs = occasion?.startAt ? Date.parse(occasion.startAt) : -Infinity;
  const endMs = occasion?.endAt ? Date.parse(occasion.endAt) : NaN;
  const valid = enabled && !Number.isNaN(endMs) && !Number.isNaN(startMs);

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
      const next = now < startMs ? startMs : now < endMs ? endMs : null;
      if (next === null) return;
      timer = setTimeout(evaluate, Math.min(Math.max(next - now, 0) + 30, MAX_TIMEOUT));
    };

    evaluate();
    const onVisible = () => {
      if (document.visibilityState === 'visible') evaluate();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [valid, startMs, endMs]);

  useEffect(() => {
    const root = document.documentElement;
    if (active && type) root.setAttribute('data-occasion', type);
    else root.removeAttribute('data-occasion');
    return () => root.removeAttribute('data-occasion');
  }, [active, type]);

  const value = useMemo<OccasionState>(
    () => (valid && active && type ? { active: true, meta: OCCASIONS[type] } : INACTIVE),
    [valid, active, type]
  );

  return <OccasionContext.Provider value={value}>{children}</OccasionContext.Provider>;
}
