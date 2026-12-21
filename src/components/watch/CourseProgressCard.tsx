'use client';

// ============================================================
// بطاقة التقدم أعلى قائمة الدروس:
// حلقة نسبة مئوية + المدة المتبقية + سلسلة أيام المشاهدة 🔥 وآخر 7 أيام
// ============================================================

import { useId } from 'react';
import { Check, Clock } from 'lucide-react';
import type { LearningStreakData } from '@/actions/progress';
import { daysLabel, formatRemaining, lastDaysKeys } from '@/lib/learning-utils';

function ProgressRing({ percent, size = 76 }: { percent: number; size?: number }) {
  const gid = useId().replace(/:/g, '');
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(100, Math.max(0, percent)) / 100);

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label="نسبة إتمام الدورة"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${gid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'var(--color-orange-400)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--color-orange-700)' }} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-[var(--glass-white-10)]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke={`url(#ring-${gid})`}
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        <span className="text-center leading-none">
          <b className="block text-lg font-black tabular-nums text-text-primary">{percent}</b>
          <small className="text-[10px] font-bold text-text-muted">%</small>
        </span>
      </span>
    </div>
  );
}

export function CourseProgressCard({
  percent,
  watchedCount,
  totalLessons,
  remainingSeconds,
  streak,
}: {
  percent: number;
  watchedCount: number;
  totalLessons: number;
  /** مجموع مدد الدروس غير المكتملة بالثواني (0 = غير معروف/لا شيء متبقٍ) */
  remainingSeconds: number;
  streak: LearningStreakData | null;
}) {
  const done = totalLessons > 0 && watchedCount >= totalLessons;
  const days = streak ? lastDaysKeys(streak.today, 7) : [];
  const active = new Set(streak?.recentDays ?? []);
  const current = streak?.currentStreak ?? 0;

  let streakNote = '';
  if (streak) {
    if (streak.activeToday) streakNote = 'سجّلت نشاط اليوم، استمر! ✅';
    else if (current > 0) streakNote = 'تعلّم اليوم للحفاظ على سلسلتك';
    else streakNote = 'شاهد درسًا اليوم لتبدأ سلسلتك';
  }

  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--accent-line)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent">
      <div className="flex items-center gap-3 p-3">
        <ProgressRing percent={percent} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-extrabold leading-snug text-text-primary">
            {done ? 'أنهيت كل الدروس 🎉' : `أنهيت ${watchedCount} من ${totalLessons} درس`}
          </p>
          {!done && remainingSeconds > 0 && (
            <p className="flex items-center gap-1.5 text-xs text-text-secondary">
              <Clock className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
              <span className="truncate">متبقي نحو {formatRemaining(remainingSeconds)}</span>
            </p>
          )}
          {done && <p className="text-xs text-text-secondary">شهادتك جاهزة للتحميل</p>}
        </div>
      </div>

      <div className="border-t border-[var(--accent-line)]/60 bg-glass-white-4 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-text-primary">
            <span className={current > 0 ? 'flame-flicker' : 'grayscale opacity-60'} aria-hidden="true">
              🔥
            </span>
            {streak === null ? (
              <span className="h-4 w-24 animate-pulse rounded bg-glass-white-10" />
            ) : current > 0 ? (
              <span>{daysLabel(current)} متتالية</span>
            ) : (
              <span className="text-text-secondary">ابدأ سلسلتك اليوم</span>
            )}
          </p>
          {streak && streak.longestStreak > 1 && (
            <span className="shrink-0 text-[11px] text-text-muted">الأطول: {streak.longestStreak}</span>
          )}
        </div>

        <ol className="mt-2 grid grid-cols-7 gap-1" aria-label="نشاطك في آخر 7 أيام">
          {(days.length ? days : Array.from({ length: 7 }, () => '')).map((d, i) => {
            const isToday = streak && d === streak.today;
            const isActive = d && active.has(d);
            const label = d
              ? new Date(`${d}T00:00:00Z`).toLocaleDateString('ar-EG', { weekday: 'narrow', timeZone: 'UTC' })
              : '';
            return (
              <li key={d || i} className="flex flex-col items-center gap-1">
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full text-[10px] transition-colors ${
                    isActive
                      ? 'bg-gradient-to-br from-accent-400 to-accent-600 text-white shadow-sm'
                      : isToday
                        ? 'border-2 border-dashed border-accent bg-transparent'
                        : 'bg-glass-white-10'
                  }`}
                  title={d || undefined}
                >
                  {isActive && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
                <span className={`text-[10px] ${isToday ? 'font-bold text-accent-text' : 'text-text-muted'}`}>{label}</span>
              </li>
            );
          })}
        </ol>

        {streakNote && <p className="mt-2 text-[11px] text-text-secondary">{streakNote}</p>}
      </div>
    </div>
  );
}
