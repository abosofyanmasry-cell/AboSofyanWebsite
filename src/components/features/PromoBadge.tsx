'use client';

import React, { useId, useMemo } from 'react';

// ============================================================
// PromoBadge — شارة الخصم الموسمي (وردة مسنّنة + شريط معلّق)
// - مرسومة بالكامل بـ SVG/CSS (بدون صورة)
// - لون الجسم والشريط = لون شارة الخصم المختار في «محتوى الموقع»
// - الوردة: نسبة الخصم + كلمة «خصم» — الشريط: اسم المناسبة
// ============================================================

export interface PromoBadgeProps {
  /** اسم المناسبة (الجمعة البيضاء...) */
  name: string;
  /** نسبة الخصم المئوية */
  percent: number;
  /** لون الشارة (hex صالح) */
  color: string;
  /** لون النص المقروء فوق اللون */
  textColor: string;
  className?: string;
}

/* ── ألوان مشتقة من لون الشارة ── */
function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function mix(hex: string, target: number, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.round(v + (target - v) * amount);
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
}

/* ── مسار الحافة المسنّنة (scallop) — يُحسب مرة واحدة ── */
function scallopPath(cx: number, cy: number, base: number, amp: number, bumps: number): string {
  const steps = 360;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    // |cos| يعطي انتفاخات دائرية مع التقاء مدبّب للداخل مثل شكل الوردة
    const r = base + amp * Math.abs(Math.cos((bumps * t) / 2));
    const x = (cx + r * Math.cos(t)).toFixed(2);
    const y = (cy + r * Math.sin(t)).toFixed(2);
    d += `${i === 0 ? 'M' : 'L'}${x} ${y} `;
  }
  return `${d}Z`;
}

const BUMPS = 22;
const GOLD_PATH = scallopPath(50, 50, 43, 4, BUMPS);
const BODY_PATH = scallopPath(50, 50, 38.5, 3.5, BUMPS);
const RIBBON_PATH = 'M19 78 H81 V147 L50 131 L19 147 Z';

function PromoBadge({ name, percent, color, textColor, className = '' }: PromoBadgeProps) {
  const uid = useId().replace(/:/g, '');
  const light = useMemo(() => mix(color, 255, 0.28), [color]);
  const dark = useMemo(() => mix(color, 0, 0.32), [color]);

  const percentText = percent.toLocaleString('ar-EG', { maximumFractionDigits: 2 });
  const label = `${name} — خصم ${percentText}%`;
  // أرقام أطول (مثل ٣٣٫٥) تحتاج خطًا أصغر لتبقى داخل الوردة
  const pSize = percentText.length >= 5 ? 20 : percentText.length >= 3 ? 25 : 30;
  const textShadow = textColor === '#FFFFFF' ? '0 1px 2px rgba(0,0,0,.35)' : 'none';

  return (
    <div
      role="img"
      aria-label={label}
      title={label}
      className={`promo-badge pointer-events-none w-[92px] select-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)] ${className}`}
      style={{ aspectRatio: '100 / 150' }}
    >
      <svg viewBox="0 0 100 150" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF1B0" />
            <stop offset="0.45" stopColor="#E9BE4B" />
            <stop offset="1" stopColor="#B8860B" />
          </linearGradient>
          <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="0.55" stopColor={color} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
          <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={dark} />
            <stop offset="0.35" stopColor={color} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
          <radialGradient id={`${uid}-gloss`} cx="0.32" cy="0.22" r="0.75">
            <stop offset="0" stopColor="#fff" stopOpacity="0.38" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* الشريط (خلف الوردة) */}
        <path d={RIBBON_PATH} fill={`url(#${uid}-ribbon)`} stroke={`url(#${uid}-gold)`} strokeWidth="2.6" strokeLinejoin="round" />

        {/* حافة ذهبية مسنّنة */}
        <path d={GOLD_PATH} fill={`url(#${uid}-gold)`} />
        {/* جسم الوردة بلون الخصم */}
        <path d={BODY_PATH} fill={`url(#${uid}-body)`} />
        <path d={BODY_PATH} fill={`url(#${uid}-gloss)`} />
        {/* حلقة داخلية رفيعة */}
        <circle cx="50" cy="50" r="33.5" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.7" strokeDasharray="1.6 1.6" />
      </svg>

      {/* نص الوردة: النسبة + خصم */}
      <div
        className="absolute inset-x-0 top-0 flex flex-col items-center justify-center text-center leading-none"
        style={{ height: '66.67%', color: textColor, textShadow }}
      >
        <span className="font-black tabular-nums" style={{ fontSize: pSize, lineHeight: 1 }}>
          {percentText}
          <span style={{ fontSize: pSize * 0.55 }}>%</span>
        </span>
        <span className="mt-1 text-[11px] font-extrabold tracking-wide">خصم</span>
      </div>

      {/* نص الشريط: اسم المناسبة */}
      <div
        className="absolute flex items-center justify-center text-center"
        style={{ left: '22%', width: '56%', top: '67%', height: '19%', color: textColor, textShadow }}
      >
        <span className="line-clamp-2 break-words text-[10px] font-extrabold leading-[1.15]">{name}</span>
      </div>
    </div>
  );
}

export { PromoBadge };
