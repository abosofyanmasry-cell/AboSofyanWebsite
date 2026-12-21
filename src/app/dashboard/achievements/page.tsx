'use client';

// ============================================================
// لوحة الإنجازات — مستواك ونقاطك + الشارات + سجل مهاراتك الحي
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  Brain,
  CalendarCheck,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Flame,
  Gem,
  GraduationCap,
  Link2,
  Lock,
  Rocket,
  Sprout,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { LevelHero } from '@/components/features/LevelHero';
import { getMySkillRecord, type SkillRecordData } from '@/actions/skill-record';
import { getMyLeaderboardStanding } from '@/actions/leaderboard';
import { evaluateBadges, TONE_CLASSES, type BadgeDef } from '@/lib/achievements';
import { cn } from '@/lib/utils';

const ICONS: Record<BadgeDef['icon'], LucideIcon> = {
  Sprout,
  BookOpenCheck,
  Rocket,
  GraduationCap,
  Crown,
  Brain,
  Flame,
  CalendarCheck,
  Gem,
  Target,
};

type Standing = Awaited<ReturnType<typeof getMyLeaderboardStanding>>;

function StatTile({ icon: Icon, value, label, hint }: { icon: LucideIcon; value: string | number; label: string; hint?: string }) {
  return (
    <li className="flex min-w-0 items-center gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-3.5">
      <span className="icon-tile h-11 w-11 shrink-0">
        <Icon size={20} />
      </span>
      <span className="min-w-0 leading-tight">
        <b className="block text-xl font-black tabular-nums text-text-primary">{value}</b>
        <span className="block truncate text-xs font-semibold text-text-secondary">{label}</span>
        {hint && <small className="block truncate text-[10px] text-text-muted">{hint}</small>}
      </span>
    </li>
  );
}

function AchievementsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="جاري التحميل">
      <div className="h-60 animate-pulse rounded-[var(--radius-lg)] bg-glass-white-6" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-[var(--radius-md)] bg-glass-white-6" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-40 animate-pulse rounded-[var(--radius-md)] bg-glass-white-6" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardAchievementsPage() {
  const { data: session } = useSession();
  const [record, setRecord] = useState<SkillRecordData | null>(null);
  const [standing, setStanding] = useState<Standing>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    Promise.all([getMySkillRecord(), getMyLeaderboardStanding()])
      .then(([r, s]) => {
        setRecord(r);
        setStanding(s);
      })
      .finally(() => setLoading(false));
  }, []);

  const badges = useMemo(
    () =>
      record
        ? evaluateBadges({
            points: record.points,
            lessonsWatched: record.lessonsWatched,
            coursesCompleted: record.coursesCompleted,
            quizzesTaken: record.quizzesTaken,
            quizAverage: record.quizAverage,
            longestStreak: record.longestStreak,
          })
        : [],
    [record]
  );
  const earnedCount = badges.filter((b) => b.earned).length;

  const url = record && typeof window !== 'undefined' ? `${window.location.origin}/skill-record/${record.code}` : '';

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* بعض المتصفحات تمنع الوصول للحافظة */
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-w-0 space-y-6">
        <header>
          <div className="flex items-center gap-2.5">
            <span className="icon-tile h-10 w-10">
              <Trophy size={20} />
            </span>
            <h1 className="text-2xl font-black text-text-primary md:text-3xl">لوحة الإنجازات</h1>
          </div>
          <p className="mt-2 text-sm text-text-secondary">نقاطك ومستواك وشاراتك، ورابط سجل مهاراتك الذي تشاركه مع أي جهة.</p>
        </header>

        {loading || !record ? (
          loading ? (
            <AchievementsSkeleton />
          ) : (
            <p className="panel text-center text-sm text-text-secondary">تعذّر تحميل بياناتك، حاول مرة أخرى لاحقًا.</p>
          )
        ) : (
          <>
            <LevelHero
              name={record.name}
              avatar={record.avatar || session?.user?.avatar}
              points={record.points}
              rank={standing?.rank}
              totalStudents={standing?.totalStudents}
              streak={record.currentStreak}
            />

            {/* إحصائيات */}
            <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile icon={BookOpenCheck} value={record.lessonsWatched} label="درس مكتمل" />
              <StatTile icon={GraduationCap} value={record.coursesCompleted} label="دورة مكتملة" />
              <StatTile
                icon={Brain}
                value={record.quizzesTaken > 0 ? `${record.quizAverage}%` : '—'}
                label="متوسط الاختبارات"
                hint={`${record.quizzesTaken} اختبار`}
              />
              <StatTile icon={Flame} value={record.longestStreak} label="أطول سلسلة (يوم)" hint={`الحالية: ${record.currentStreak}`} />
            </ul>

            {/* الشارات */}
            <section aria-labelledby="badges-heading" className="space-y-3">
              <div className="flex items-end justify-between gap-3">
                <h2 id="badges-heading" className="text-lg font-black text-text-primary">
                  شاراتي
                </h2>
                <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-extrabold tabular-nums text-accent-text">
                  {earnedCount} / {badges.length}
                </span>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {badges.map((b) => {
                  const Icon = ICONS[b.icon];
                  const tone = TONE_CLASSES[b.tone];
                  return (
                    <li
                      key={b.id}
                      className={cn(
                        'relative flex flex-col items-center gap-2 rounded-[var(--radius-md)] border p-4 text-center transition-all',
                        b.earned
                          ? 'border-[var(--accent-line)] bg-[var(--color-bg-secondary)] shadow-sm hover:-translate-y-1 hover:shadow-md'
                          : 'border-glass-white-10 bg-glass-white-4'
                      )}
                    >
                      <span
                        className={cn(
                          'relative grid h-14 w-14 place-items-center rounded-full',
                          b.earned
                            ? cn('bg-gradient-to-br text-white shadow-lg ring-4', tone.bg, tone.ring)
                            : 'bg-glass-white-10 text-text-muted'
                        )}
                      >
                        {b.earned ? <Icon className="h-6 w-6" aria-hidden="true" /> : <Lock className="h-5 w-5" aria-hidden="true" />}
                        {b.earned && (
                          <span className="absolute -bottom-1 -left-1 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-[var(--color-bg-secondary)]">
                            <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      <b className={cn('text-sm font-extrabold leading-snug', b.earned ? 'text-text-primary' : 'text-text-secondary')}>
                        {b.title}
                      </b>
                      <small className="text-[11px] leading-snug text-text-muted">{b.description}</small>
                      {!b.earned && (
                        <div className="w-full">
                          <div
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={b.target}
                            aria-valuenow={b.currentValue}
                            aria-label={`تقدم شارة ${b.title}`}
                            className="h-1.5 w-full overflow-hidden rounded-full bg-glass-white-10"
                          >
                            <div className="h-full rounded-full bg-gradient-to-l from-accent-400 to-accent-600" style={{ width: `${b.progress}%` }} />
                          </div>
                          <span className="mt-1 block text-[10px] font-bold tabular-nums text-text-muted">
                            {b.currentValue} / {b.target}
                          </span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* سجل المهارات الحي */}
            <section
              aria-labelledby="record-heading"
              className="rounded-[var(--radius-lg)] border border-[var(--accent-line)] bg-gradient-to-br from-[var(--accent-soft)] to-transparent p-4 sm:p-6"
            >
              <div className="mb-2 flex items-center gap-2">
                <Link2 size={20} className="text-accent-text" aria-hidden="true" />
                <h2 id="record-heading" className="text-lg font-black text-text-primary">
                  سجل مهاراتي الحي
                </h2>
              </div>
              <p className="mb-4 text-sm text-text-secondary">
                رابط واحد دائم يكبر معك؛ كل دورة تُنهيها أو مستوى تصل إليه يُضاف تلقائيًا لنفس الرابط.
              </p>
              <div className="mb-3 flex items-center gap-2">
                <input
                  readOnly
                  dir="ltr"
                  value={url}
                  aria-label="رابط سجل المهارات"
                  className="min-w-0 flex-1 truncate rounded-[var(--radius-sm)] border border-glass-white-15 bg-[var(--color-bg-default)] p-2.5 text-xs text-text-secondary outline-none"
                />
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] bg-accent-solid px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-accent-solid-hover"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'تم النسخ' : 'نسخ'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <Link
                  href={`/skill-record/${record.code}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-bold text-accent-text hover:underline"
                >
                  عرض السجل
                  <ExternalLink size={14} />
                </Link>
                <Link href="/dashboard/leaderboard" className="inline-flex items-center gap-1 font-bold text-accent-text hover:underline">
                  <Trophy size={14} />
                  لوحة الصدارة
                </Link>
              </div>
            </section>

            {/* تقدمي في الدورات */}
            {record.courses.length > 0 && (
              <section aria-labelledby="courses-heading" className="space-y-3">
                <h2 id="courses-heading" className="text-lg font-black text-text-primary">
                  تقدمي في الدورات
                </h2>
                <ul className="space-y-2">
                  {record.courses.map((c) => (
                    <li
                      key={c.courseId}
                      className="flex items-center gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-3.5"
                    >
                      <span
                        className={cn(
                          'grid h-10 w-10 shrink-0 place-items-center rounded-full',
                          c.completed ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-[var(--accent-soft)] text-accent-text'
                        )}
                      >
                        {c.completed ? <CheckCircle2 size={20} /> : <BookOpen size={18} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/courses/${c.courseSlug}/watch`}
                          className="block truncate text-sm font-bold text-text-primary hover:text-accent-text"
                        >
                          {c.courseTitle}
                        </Link>
                        <div className="mt-1.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-glass-white-10" aria-hidden="true">
                            <div
                              className={cn(
                                'h-full rounded-full',
                                c.completed ? 'bg-emerald-500' : 'bg-gradient-to-l from-accent-400 to-accent-600'
                              )}
                              style={{ width: `${c.percent}%` }}
                            />
                          </div>
                          <span className="w-9 shrink-0 text-left text-[11px] font-bold tabular-nums text-text-secondary">
                            {c.percent}%
                          </span>
                        </div>
                      </div>
                      {c.completed && (
                        <Link
                          href={`/courses/${c.courseSlug}/certificate`}
                          title="عرض الشهادة"
                          aria-label={`عرض شهادة ${c.courseTitle}`}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-sm)] border border-glass-white-10 text-accent-text hover:bg-[var(--accent-soft)]"
                        >
                          <Award size={18} />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* اختصارات */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Link
                href="/dashboard/courses"
                className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4 transition-colors hover:border-[var(--accent-line)]"
              >
                <span className="icon-tile h-10 w-10 shrink-0">
                  <BookOpen size={18} />
                </span>
                <span className="min-w-0">
                  <b className="block text-text-primary">دوراتي</b>
                  <small className="text-text-muted">أكمل المشاهدة من حيث توقفت</small>
                </span>
              </Link>
              <Link
                href="/dashboard/certificates"
                className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4 transition-colors hover:border-[var(--accent-line)]"
              >
                <span className="icon-tile h-10 w-10 shrink-0">
                  <Award size={18} />
                </span>
                <span className="min-w-0">
                  <b className="block text-text-primary">شهاداتي</b>
                  <small className="text-text-muted">اعرض وحمّل شهادات الإتمام</small>
                </span>
              </Link>
            </div>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
