// ============================================================
// MyCoursesPanel — "دوراتي": كل الدورات المشترك فيها + التقدّم + تابع من حيث توقفت
// ============================================================

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, BookOpen, CheckCircle2, History, PlayCircle, Search, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ImageWithFallback, Skeleton } from '@/components/ui';
import { getMyCoursesOverview, type MyCourseRow, type MyCourseStatus } from '@/actions/my-courses';
import { ContinueWatchingCard, pickResumeRow, rowResumeHref } from '@/components/features/ContinueWatchingCard';
import { formatClock } from '@/lib/learning-utils';

type Filter = 'all' | MyCourseStatus;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'learning', label: 'قيد التعلم' },
  { id: 'todo', label: 'لم تبدأ' },
  { id: 'done', label: 'مكتملة' },
];

const statusLabel: Record<MyCourseStatus, string> = {
  todo: 'لم تبدأ بعد',
  learning: 'قيد التعلم',
  done: 'مكتملة',
};

const statusPill: Record<MyCourseStatus, string> = {
  todo: 'bg-black/55 text-white',
  learning: 'bg-accent text-white',
  done: 'bg-success text-white',
};

const watchHref = rowResumeHref;

function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 flex-1 overflow-hidden rounded-full bg-glass-white-8"
      >
        <div
          className="h-full rounded-full bg-gradient-to-l from-accent-500 to-accent-300 transition-all duration-700"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-10 shrink-0 text-left text-xs font-bold tabular-nums text-text-secondary">{percent}%</span>
    </div>
  );
}

export function MyCoursesPanel() {
  const [rows, setRows] = useState<MyCourseRow[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let alive = true;
    getMyCoursesOverview()
      .then((r) => alive && setRows(r))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, []);

  const counts = useMemo(() => {
    const list = rows ?? [];
    return {
      all: list.length,
      learning: list.filter((r) => r.status === 'learning').length,
      todo: list.filter((r) => r.status === 'todo').length,
      done: list.filter((r) => r.status === 'done').length,
    };
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) => (filter === 'all' || r.status === filter) && (!q || r.title.toLowerCase().includes(q))
    );
  }, [rows, filter, query]);

  // أحدث دورة شاهد فيها الطالب (أو أول دورة لم تبدأ)
  const resume = useMemo(() => pickResumeRow(rows ?? []), [rows]);

  const stats = [
    { icon: BookOpen, value: counts.all, label: 'دورة مسجّلة' },
    { icon: PlayCircle, value: counts.learning, label: 'قيد التعلم' },
    { icon: CheckCircle2, value: counts.done, label: 'مكتملة' },
    { icon: Award, value: counts.done, label: 'شهادة' },
  ];

  return (
    <section className="min-w-0 space-y-6">
      <header>
        <h1 className="text-2xl font-black text-text-primary md:text-3xl">دوراتي</h1>
        <p className="mt-1 text-sm text-text-secondary">
          كل الدورات المشترك فيها في مكان واحد — تابع تقدمك وأكمل من حيث توقفت.
        </p>
      </header>

      {rows === null ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 rounded-[var(--radius-md)]" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-72 rounded-[var(--radius-lg)]" />
            ))}
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="panel flex flex-col items-center gap-3 py-14 text-center">
          <BookOpen size={30} className="text-text-muted" />
          <p className="text-text-secondary">لا توجد دورات مسجلة بعد</p>
          <Link
            href="/courses"
            className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-gradient-to-br from-accent-600 to-accent-700 px-5 text-sm font-bold text-white"
          >
            تصفّح الدورات
          </Link>
        </div>
      ) : (
        <>
          {/* إحصائيات */}
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map((s) => (
              <li
                key={s.label}
                className="flex min-w-0 items-center gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-3"
              >
                <span className="icon-tile h-10 w-10 shrink-0">
                  <s.icon size={18} />
                </span>
                <span className="min-w-0 leading-tight">
                  <b className="block text-lg font-extrabold text-text-primary">{s.value}</b>
                  <span className="block truncate text-xs text-text-muted">{s.label}</span>
                </span>
              </li>
            ))}
          </ul>

          {/* أكمل المشاهدة */}
          {resume && <ContinueWatchingCard row={resume} />}

          {/* فلاتر + بحث */}
          <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div role="tablist" aria-label="تصفية الدورات" className="flex gap-2 overflow-x-auto pb-1 thin-scrollbar">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                    filter === f.id
                      ? 'bg-accent-solid text-white shadow-sm'
                      : 'bg-glass-white-6 text-text-primary hover:bg-glass-white-10'
                  )}
                >
                  {f.label}
                  <em className="text-xs not-italic opacity-80">{counts[f.id]}</em>
                </button>
              ))}
            </div>
            <label className="relative block w-full md:w-64">
              <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم الدورة…"
                aria-label="ابحث باسم الدورة"
                className="h-10 w-full rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] pr-9 pl-3 text-base text-text-primary outline-none focus:border-accent sm:text-sm"
              />
            </label>
          </div>

          {/* الدورات */}
          {visible.length === 0 ? (
            <p className="panel text-center text-sm text-text-secondary">لا توجد دورات مطابقة</p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((c) => (
                <li
                  key={c.courseId}
                  className="surface-card flex min-w-0 flex-col overflow-hidden !rounded-[var(--radius-lg)]"
                >
                  <Link href={watchHref(c)} tabIndex={-1} aria-hidden="true" className="relative block aspect-video">
                    <ImageWithFallback src={c.thumbnail} alt="" fill className="object-cover" sizes="(max-width: 640px) 100vw, 320px" />
                    <span className={cn('absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold', statusPill[c.status])}>
                      {statusLabel[c.status]}
                    </span>
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
                    <h3 className="text-base font-extrabold leading-snug text-text-primary [overflow-wrap:anywhere]">
                      <Link href={watchHref(c)} className="hover:text-accent-600 dark:hover:text-accent-300">
                        {c.title}
                      </Link>
                    </h3>
                    {c.instructorName && <p className="truncate text-xs text-text-muted">{c.instructorName}</p>}
                    <div className="mt-auto space-y-2">
                      <ProgressBar percent={c.percent} />
                      <p className="text-xs text-text-muted">
                        {c.watchedCount} من {c.totalLessons} درس
                        {c.status === 'learning' && c.resumeLessonNumber ? (
                          <>
                            {' '}· التالي: الدرس {c.resumeLessonNumber}
                            {c.resumeSeconds > 0 ? ` من ${formatClock(c.resumeSeconds)}` : ''}
                          </>
                        ) : null}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={watchHref(c)}
                        className={cn(
                          'inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] text-sm font-bold transition-colors',
                          c.status === 'done'
                            ? 'bg-glass-white-6 text-text-primary hover:bg-glass-white-10'
                            : 'bg-gradient-to-br from-accent-600 to-accent-700 text-white'
                        )}
                      >
                        {c.status === 'done' ? 'مراجعة الدورة' : c.status === 'todo' ? 'ابدأ الدورة' : 'أكمل المشاهدة'}
                        <ArrowLeft size={16} />
                      </Link>
                      {c.status === 'done' && (
                        <Link
                          href={`/courses/${c.slug}/certificate`}
                          title="عرض الشهادة"
                          aria-label={`عرض شهادة ${c.title}`}
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-md)] border border-glass-white-10 text-accent-600 hover:bg-[var(--accent-soft)] dark:text-accent-300"
                        >
                          <Award size={18} />
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
