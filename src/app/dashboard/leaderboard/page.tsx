'use client';

// ============================================================
// لوحة الصدارة — أفضل الطلاب بناءً على النقاط
// تصميم: بطاقة مستواك + منصة تتويج لأول 3 + قائمة الباقي
// ============================================================

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { ChevronDown, Crown, Flame, Info, Trophy } from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { LevelHero, levelIcon } from '@/components/features/LevelHero';
import { getLeaderboard, getMyLeaderboardStanding, type LeaderboardRow } from '@/actions/leaderboard';
import { getMyLearningStreak } from '@/actions/progress';
import {
  LEVELS,
  MAX_POINTS_PER_QUIZ,
  POINTS_PER_COURSE_COMPLETION,
  POINTS_PER_LESSON,
  STREAK_BONUS_PER_DAY,
} from '@/lib/gamification';
import { cn } from '@/lib/utils';

type Standing = Awaited<ReturnType<typeof getMyLeaderboardStanding>>;

const PODIUM = {
  1: {
    pedestal: 'from-amber-300 via-amber-400 to-amber-600 h-28 sm:h-36',
    ring: 'ring-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.45)]',
    label: 'text-amber-950',
    avatar: 'h-16 w-16 sm:h-24 sm:w-24',
  },
  2: {
    pedestal: 'from-slate-200 via-slate-300 to-slate-400 h-20 sm:h-28',
    ring: 'ring-slate-300 shadow-[0_0_20px_rgba(203,213,225,0.35)]',
    label: 'text-slate-800',
    avatar: 'h-14 w-14 sm:h-20 sm:w-20',
  },
  3: {
    pedestal: 'from-orange-300 via-orange-500 to-orange-700 h-16 sm:h-24',
    ring: 'ring-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.35)]',
    label: 'text-orange-950',
    avatar: 'h-14 w-14 sm:h-20 sm:w-20',
  },
} as const;

function Avatar({ name, src, className }: { name: string; src?: string; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} className={cn('shrink-0 rounded-full object-cover', className)} />
  ) : (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 font-black text-white',
        className
      )}
      aria-hidden="true"
    >
      {name?.[0] || '?'}
    </span>
  );
}

function PodiumColumn({ row, isMe }: { row: LeaderboardRow; isMe: boolean }) {
  const place = row.rank as 1 | 2 | 3;
  const s = PODIUM[place];
  const LevelIcon = levelIcon(row.points);

  return (
    <li className="flex min-w-0 flex-col items-center justify-end">
      <div className="relative mb-2 flex flex-col items-center">
        {place === 1 && <Crown className="mb-1 h-7 w-7 text-amber-400 drop-shadow sm:h-9 sm:w-9" aria-hidden="true" />}
        <Avatar name={row.name} src={row.avatar} className={cn(s.avatar, 'text-xl ring-4', s.ring)} />
        <span className="absolute -bottom-2 grid h-6 w-6 place-items-center rounded-full bg-[var(--color-bg-secondary)] text-accent-text shadow ring-1 ring-glass-white-15">
          <LevelIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 w-full truncate px-1 text-center text-xs font-extrabold text-text-primary sm:text-sm">
        {row.name}
        {isMe && <span className="ms-1 text-[10px] text-accent-text">(أنت)</span>}
      </p>
      <p className="text-[10px] text-text-muted sm:text-xs">{row.level}</p>

      <div
        className={cn(
          'mt-2 flex w-full flex-col items-center justify-start rounded-t-[var(--radius-md)] bg-gradient-to-b pt-2 shadow-inner',
          s.pedestal,
          s.label
        )}
      >
        <span className="text-2xl font-black leading-none sm:text-4xl">{place}</span>
        <b className="mt-1 text-sm tabular-nums sm:text-lg">{row.points.toLocaleString('ar-EG')}</b>
        <small className="text-[10px] font-semibold opacity-75">نقطة</small>
      </div>
    </li>
  );
}

function ListRow({ row, isMe, avatarFallback }: { row: LeaderboardRow; isMe: boolean; avatarFallback?: string }) {
  const LevelIcon = levelIcon(row.points);
  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-[var(--radius-md)] border p-3 transition-colors',
        isMe
          ? 'border-[var(--accent-line)] bg-[var(--accent-soft)]'
          : 'border-glass-white-10 bg-[var(--color-bg-secondary)] hover:border-[var(--accent-line)]'
      )}
      aria-current={isMe ? 'true' : undefined}
    >
      <span className="w-8 shrink-0 text-center text-sm font-black tabular-nums text-text-muted">{row.rank}</span>
      <Avatar name={row.name} src={row.avatar || avatarFallback} className="h-10 w-10 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-bold text-text-primary">
          <span className="truncate">{row.name}</span>
          {isMe && <span className="shrink-0 rounded-full bg-accent-solid px-2 py-0.5 text-[10px] font-extrabold text-white">أنت</span>}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-text-muted">
          <span className="inline-flex items-center gap-1 font-semibold text-text-secondary">
            <LevelIcon className="h-3 w-3 text-accent-text" aria-hidden="true" />
            {row.level}
          </span>
          <span>{row.coursesCompleted} دورة</span>
          <span>{row.quizzesTaken} اختبار</span>
          {row.currentStreak > 0 && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-orange-600 dark:text-orange-300">
              <Flame className="h-3 w-3" aria-hidden="true" />
              {row.currentStreak}
            </span>
          )}
        </p>
      </div>
      <div className="shrink-0 text-left leading-tight">
        <b className="block text-base font-black tabular-nums text-accent-text">{row.points.toLocaleString('ar-EG')}</b>
        <small className="text-[10px] text-text-muted">نقطة</small>
      </div>
    </li>
  );
}

function LeaderboardSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="جاري التحميل">
      <div className="h-56 animate-pulse rounded-[var(--radius-lg)] bg-glass-white-6" />
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 animate-pulse rounded-[var(--radius-md)] bg-glass-white-6" />
        ))}
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-[var(--radius-md)] bg-glass-white-6" />
      ))}
    </div>
  );
}

export default function LeaderboardPage() {
  const { data: session } = useSession();
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [mine, setMine] = useState<Standing>(null);
  const [myStreak, setMyStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getLeaderboard(50), getMyLeaderboardStanding(), getMyLearningStreak()])
      .then(([lb, standing, streak]) => {
        setRows(lb);
        setMine(standing);
        setMyStreak(streak.currentStreak);
      })
      .finally(() => setLoading(false));
  }, []);

  const myId = session?.user?.id;
  const podium = rows.length >= 3 ? rows.slice(0, 3) : [];
  const rest = rows.length >= 3 ? rows.slice(3) : rows;
  const iAmListed = !!myId && rows.some((r) => r.userId === myId);
  // ترتيب العرض على المنصة: الثاني — الأول — الثالث
  const podiumOrder = podium.length === 3 ? [podium[1], podium[0], podium[2]] : [];

  return (
    <ProtectedRoute>
      <div className="min-w-0 space-y-6">
        <header>
          <div className="flex items-center gap-2.5">
            <span className="icon-tile h-10 w-10">
              <Trophy size={20} />
            </span>
            <h1 className="text-2xl font-black text-text-primary md:text-3xl">لوحة الصدارة</h1>
          </div>
          <p className="mt-2 text-sm text-text-secondary">
            نقاط تُحسب مع كل درس تنهيه وكل اختبار تجتازه، وكل دورة كاملة تمنحك دفعة إضافية.
          </p>
        </header>

        {loading ? (
          <LeaderboardSkeleton />
        ) : (
          <>
            {mine && (
              <LevelHero
                name={session?.user?.name || undefined}
                avatar={session?.user?.avatar}
                points={mine.points}
                rank={mine.rank}
                totalStudents={mine.totalStudents}
                streak={myStreak}
              />
            )}

            {rows.length === 0 ? (
              <div className="panel flex flex-col items-center gap-3 py-14 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full bg-[var(--accent-soft)] text-accent-text">
                  <Trophy className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="font-bold text-text-primary">لا توجد نقاط بعد</p>
                <p className="text-sm text-text-secondary">ابدأ بمشاهدة الدروس وحل الاختبارات لتظهر هنا.</p>
              </div>
            ) : (
              <>
                {podiumOrder.length === 3 && (
                  <section
                    aria-label="أفضل ثلاثة طلاب"
                    className="relative overflow-hidden rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-3 pt-8 sm:px-8"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[var(--accent-soft)] to-transparent"
                    />
                    <ol className="relative mx-auto grid max-w-2xl grid-cols-3 items-end gap-2 sm:gap-4">
                      {podiumOrder.map((r) => (
                        <PodiumColumn key={r.userId} row={r} isMe={r.userId === myId} />
                      ))}
                    </ol>
                  </section>
                )}

                {rest.length > 0 && (
                  <section aria-label="باقي الترتيب">
                    <h2 className="mb-3 text-sm font-extrabold text-text-secondary">
                      {podiumOrder.length === 3 ? 'باقي المتصدّرين' : 'أفضل الطلاب'}
                    </h2>
                    <ul className="space-y-2">
                      {rest.map((r) => (
                        <ListRow key={r.userId} row={r} isMe={r.userId === myId} />
                      ))}
                    </ul>
                  </section>
                )}

                {/* ترتيبي لو لم أكن ضمن أفضل 50 */}
                {mine && !iAmListed && (
                  <section aria-label="ترتيبك">
                    <p className="mb-2 text-center text-xl tracking-[0.4em] text-text-muted" aria-hidden="true">
                      ⋯
                    </p>
                    <ul>
                      <ListRow
                        isMe
                        avatarFallback={session?.user?.avatar}
                        row={{
                          userId: myId || 'me',
                          name: session?.user?.name || 'أنت',
                          avatar: session?.user?.avatar,
                          points: mine.points,
                          level: mine.level,
                          coursesCompleted: 0,
                          lessonsWatched: 0,
                          quizzesTaken: 0,
                          currentStreak: myStreak,
                          rank: mine.rank,
                        }}
                      />
                    </ul>
                  </section>
                )}
              </>
            )}

            {/* كيف تُحسب النقاط */}
            <details className="group rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-extrabold text-text-primary">
                <Info className="h-4 w-4 text-accent-text" aria-hidden="true" />
                كيف تُحسب النقاط والمستويات؟
                <ChevronDown className="ms-auto h-4 w-4 text-text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <ul className="space-y-2 text-sm text-text-secondary">
                  <li className="flex justify-between gap-3 rounded-[var(--radius-sm)] bg-glass-white-4 px-3 py-2">
                    <span>إنهاء درس</span>
                    <b className="text-text-primary">+{POINTS_PER_LESSON}</b>
                  </li>
                  <li className="flex justify-between gap-3 rounded-[var(--radius-sm)] bg-glass-white-4 px-3 py-2">
                    <span>اختبار (حسب نسبتك)</span>
                    <b className="text-text-primary">حتى +{MAX_POINTS_PER_QUIZ}</b>
                  </li>
                  <li className="flex justify-between gap-3 rounded-[var(--radius-sm)] bg-glass-white-4 px-3 py-2">
                    <span>إتمام دورة كاملة</span>
                    <b className="text-text-primary">+{POINTS_PER_COURSE_COMPLETION}</b>
                  </li>
                  <li className="flex justify-between gap-3 rounded-[var(--radius-sm)] bg-glass-white-4 px-3 py-2">
                    <span>كل يوم متتالٍ 🔥</span>
                    <b className="text-text-primary">+{STREAK_BONUS_PER_DAY}</b>
                  </li>
                </ul>
                <ol className="space-y-2 text-sm">
                  {LEVELS.map((l) => (
                    <li
                      key={l.name}
                      className={cn(
                        'flex justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2',
                        mine?.level === l.name
                          ? 'bg-[var(--accent-soft)] font-bold text-accent-text'
                          : 'bg-glass-white-4 text-text-secondary'
                      )}
                    >
                      <span>{l.name}</span>
                      <span className="tabular-nums">{l.min.toLocaleString('ar-EG')}+</span>
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
