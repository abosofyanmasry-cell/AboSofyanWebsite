'use client';

// ============================================================
// LevelHero — بطاقة المستوى والنقاط (تُستخدم في لوحة الصدارة ولوحة الإنجازات)
// حلقة تقدم نحو المستوى التالي + الترتيب + سلسلة الأيام
// ============================================================

import { useId } from 'react';
import { Crown, Flame, GraduationCap, Medal, Rocket, Sprout, Gem, TrendingUp, type LucideIcon } from 'lucide-react';
import { LEVELS, getLevel } from '@/lib/gamification';
import { daysLabel } from '@/lib/learning-utils';

const LEVEL_ICONS: LucideIcon[] = [Sprout, GraduationCap, Rocket, Medal, Gem, Crown];

export function levelIcon(points: number): LucideIcon {
  const idx = LEVELS.findIndex((l) => l.name === getLevel(points).name);
  return LEVEL_ICONS[Math.max(0, idx)] ?? Sprout;
}

/** نسبة التقدم داخل المستوى الحالي نحو التالي (100 لو وصل لآخر مستوى) */
export function levelProgress(points: number): number {
  const lvl = getLevel(points);
  if (!lvl.next) return 100;
  const span = lvl.next.min - lvl.min;
  return Math.max(0, Math.min(100, Math.round(((points - lvl.min) / span) * 100)));
}

export function LevelHero({
  name,
  avatar,
  points,
  rank,
  totalStudents,
  streak,
  title,
}: {
  name?: string;
  avatar?: string;
  points: number;
  rank?: number;
  totalStudents?: number;
  streak?: number;
  title?: string;
}) {
  const gid = useId().replace(/:/g, '');
  const lvl = getLevel(points);
  const Icon = levelIcon(points);
  const pct = levelProgress(points);
  const toNext = lvl.next ? Math.max(0, lvl.next.min - points) : 0;

  const size = 112;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <section
      className="relative isolate overflow-hidden rounded-[var(--radius-lg)] border border-white/10 bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#7c2d12] p-5 text-white shadow-xl sm:p-7"
      aria-label="مستواك ونقاطك"
    >
      {/* زخارف */}
      <span aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent-500/25 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-20 right-10 h-56 w-56 rounded-full bg-indigo-500/25 blur-3xl" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.06]"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '18px 18px' }}
      />

      <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-right">
        {/* حلقة المستوى */}
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={`${pct}% نحو المستوى التالي`}>
            <defs>
              <linearGradient id={`lvl-${gid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fdba74" />
                <stop offset="100%" stopColor="var(--color-orange-500)" />
              </linearGradient>
            </defs>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={`url(#lvl-${gid})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - pct / 100)}
              style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
          </svg>
          <span className="absolute inset-3 grid place-items-center overflow-hidden rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt={name || ''} className="h-full w-full object-cover" />
            ) : (
              <Icon className="h-10 w-10 text-accent-300" aria-hidden="true" />
            )}
          </span>
          <span className="absolute -bottom-1 left-1/2 grid h-8 w-8 -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 shadow-lg ring-2 ring-[#1e1b4b]">
            <Icon className="h-4 w-4 text-white" aria-hidden="true" />
          </span>
        </div>

        {/* النصوص */}
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className="text-xs font-semibold text-white/60">{title || 'مستواك الحالي'}</p>
            <h2 className="text-2xl font-black leading-tight sm:text-3xl">{lvl.name}</h2>
          </div>

          <div className="flex items-baseline justify-center gap-2 sm:justify-start">
            <b className="text-4xl font-black tabular-nums text-accent-300">{points.toLocaleString('ar-EG')}</b>
            <span className="text-sm font-semibold text-white/70">نقطة</span>
          </div>

          <div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
              <div
                className="h-full rounded-full bg-gradient-to-l from-accent-300 to-accent-500 transition-[width] duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-white/70">
              {lvl.next ? (
                <>
                  يتبقى <b className="text-white">{toNext.toLocaleString('ar-EG')}</b> نقطة للوصول إلى «{lvl.next.name}»
                </>
              ) : (
                'وصلت إلى أعلى مستوى، أنت أسطورة! 👑'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            {rank !== undefined && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/15">
                <TrendingUp className="h-3.5 w-3.5 text-accent-300" aria-hidden="true" />
                الترتيب #{rank}
                {totalStudents ? <span className="font-medium text-white/60">من {totalStudents}</span> : null}
              </span>
            )}
            {streak !== undefined && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/15">
                <Flame className={`h-3.5 w-3.5 ${streak > 0 ? 'text-accent-300' : 'text-white/40'}`} aria-hidden="true" />
                {streak > 0 ? `${daysLabel(streak)} متتالية` : 'لا توجد سلسلة بعد'}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
