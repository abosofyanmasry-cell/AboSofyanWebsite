'use client';

import { useMemo } from 'react';

const COLORS = ['#f97316', '#fb923c', '#fbbf24', '#34d399', '#60a5fa', '#a78bfa', '#f472b6'];

/** كونفيتي خفيف بـ CSS فقط (بدون مكتبات) — يُعرض مرة واحدة داخل أقرب عنصر relative */
export function Confetti({ pieces = 42 }: { pieces?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => {
        // توزيع شبه عشوائي ثابت لكل قطعة (بدون Math.random لتفادي اختلاف التصيير)
        const a = (i * 9301 + 49297) % 233280;
        const r1 = a / 233280;
        const r2 = ((i * 7919 + 1237) % 1000) / 1000;
        const r3 = ((i * 104729 + 3571) % 1000) / 1000;
        return {
          left: `${Math.round(r1 * 100)}%`,
          color: COLORS[i % COLORS.length],
          delay: `${(r2 * 0.9).toFixed(2)}s`,
          duration: `${(2.6 + r3 * 1.6).toFixed(2)}s`,
          drift: `${Math.round((r3 - 0.5) * 140)}px`,
          rotate: `${Math.round(360 + r2 * 540)}deg`,
          wide: i % 3 === 0,
        };
      }),
    [pieces]
  );

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={
            {
              left: p.left,
              background: p.color,
              width: p.wide ? 12 : 8,
              height: p.wide ? 8 : 14,
              '--cf-delay': p.delay,
              '--cf-d': p.duration,
              '--cf-x': p.drift,
              '--cf-r': p.rotate,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
