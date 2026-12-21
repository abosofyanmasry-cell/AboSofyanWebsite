'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { Reveal } from './Reveal';

export interface StatItem {
  value: string | number;
  label: string;
  /** أيقونة اختيارية تظهر بجانب الرقم */
  icon?: React.ReactNode;
}

export interface StatsBarProps {
  stats: StatItem[];
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toEn = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
const toAr = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);

/** عدّاد يصعد من صفر للرقم عند الظهور (يدعم الأرقام العربية + اللواحق مثل ٪ و +) */
function CountUp({ value }: { value: string | number }) {
  const raw = String(value);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const reduce = useReducedMotion();
  const arabic = /[٠-٩]/.test(raw);
  const match = toEn(raw).match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!match || !inView || reduce) return;
    const target = parseFloat(match[2]);
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min((t - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduce, raw]);

  if (!match || reduce) return <span ref={ref}>{raw}</span>;
  const shown = inView ? n : 0;
  return (
    <span ref={ref}>
      {match[1]}
      {arabic ? toAr(shown) : shown}
      {match[3]}
    </span>
  );
}

function StatsBar({ stats }: StatsBarProps) {
  if (!stats || stats.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-4 md:flex md:flex-wrap md:justify-center md:gap-7">
      {stats.map((stat, index) => (
        <Reveal key={index} delay={index * 0.1} className="md:min-w-[240px]">
          <div className="group surface-card flex h-full flex-col items-center gap-3 overflow-hidden px-6 py-8 text-center">
            <span className="pointer-events-none absolute -top-12 left-1/2 h-28 w-28 -translate-x-1/2 rounded-full bg-accent-500/15 blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            {stat.icon && (
              <span className="icon-tile relative h-14 w-14 [&>svg]:h-6 [&>svg]:w-6">{stat.icon}</span>
            )}
            <span className="relative text-4xl md:text-5xl font-black text-gradient-accent leading-none">
              <CountUp value={stat.value} />
            </span>
            <span className="relative text-sm font-semibold text-text-muted">{stat.label}</span>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export { StatsBar, CountUp };
