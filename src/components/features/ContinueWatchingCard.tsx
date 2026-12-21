'use client';

// ============================================================
// ContinueWatchingCard — «أكمل المشاهدة»: يعيد الطالب لنفس الدرس ونفس الدقيقة
// ============================================================

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, History, Play } from 'lucide-react';
import { ImageWithFallback, Skeleton } from '@/components/ui';
import { getMyCoursesOverview, type MyCourseRow } from '@/actions/my-courses';
import { resumeHref } from '@/lib/resume';
import { formatClock } from '@/lib/learning-utils';

/** أحدث دورة شاهد فيها الطالب شيئًا، وإلا أول دورة لم تبدأ */
export function pickResumeRow(rows: MyCourseRow[]): MyCourseRow | undefined {
  const learning = rows
    .filter((r) => r.status === 'learning')
    .sort((a, b) => (b.lastWatchedAt || '').localeCompare(a.lastWatchedAt || ''));
  return learning[0] ?? rows.find((r) => r.status === 'todo');
}

export function rowResumeHref(r: MyCourseRow) {
  return resumeHref(r.slug, { lessonId: r.resumeLessonId, seconds: r.resumeSeconds });
}

export function ContinueWatchingCard({ row }: { row: MyCourseRow }) {
  const href = rowResumeHref(row);
  const fresh = row.status === 'todo';

  return (
    <Link
      href={href}
      className="surface-card group relative flex min-w-0 flex-col gap-4 overflow-hidden !rounded-[var(--radius-lg)] p-3 sm:flex-row sm:items-center"
    >
      <span className="relative aspect-video w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] sm:w-52">
        <ImageWithFallback src={row.thumbnail} alt={row.title} fill className="object-cover transition-transform duration-500 group-hover:scale-105" sizes="208px" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
        <span className="absolute left-1/2 top-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-accent-600 shadow-xl transition-transform group-hover:scale-110">
          <Play className="h-6 w-6 translate-x-px" fill="currentColor" aria-hidden="true" />
        </span>
        <span className="absolute inset-x-0 bottom-0 h-1.5 bg-white/25" aria-hidden="true">
          <span className="block h-full bg-gradient-to-l from-accent-400 to-accent-600" style={{ width: `${row.percent}%` }} />
        </span>
      </span>

      <span className="min-w-0 flex-1 space-y-2">
        <small className="inline-flex items-center gap-1.5 text-xs font-bold text-accent-600 dark:text-accent-300">
          <History size={14} aria-hidden="true" />
          {fresh ? 'ابدأ رحلتك' : 'أكمل من حيث توقفت'}
        </small>
        <b className="block text-base font-extrabold text-text-primary [overflow-wrap:anywhere]">{row.title}</b>
        {row.resumeLessonTitle && (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-secondary">
            <span className="min-w-0 truncate">
              الدرس {row.resumeLessonNumber}: {row.resumeLessonTitle}
            </span>
            {row.resumeSeconds > 0 && (
              <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold tabular-nums text-accent-text">
                من {formatClock(row.resumeSeconds)}
              </span>
            )}
          </span>
        )}
        <span className="flex items-center gap-2">
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-glass-white-8" aria-hidden="true">
            <span className="block h-full rounded-full bg-gradient-to-l from-accent-500 to-accent-300" style={{ width: `${row.percent}%` }} />
          </span>
          <span className="w-10 shrink-0 text-left text-xs font-bold tabular-nums text-text-secondary">{row.percent}%</span>
        </span>
      </span>

      <span className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-600 to-accent-700 px-5 text-sm font-bold text-white">
        {fresh ? 'ابدأ التعلم' : 'أكمل المشاهدة'}
        <ArrowLeft size={16} />
      </span>
    </Link>
  );
}

/** نسخة ذاتية الجلب لوضعها أعلى لوحة الطالب (الملف الشخصي) — لا تظهر لو لا توجد دورات */
export function ContinueWatching() {
  const [row, setRow] = useState<MyCourseRow | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    getMyCoursesOverview()
      .then((rows) => alive && setRow(pickResumeRow(rows) ?? null))
      .catch(() => alive && setRow(null));
    return () => {
      alive = false;
    };
  }, []);

  if (row === undefined) return <Skeleton className="h-32 rounded-[var(--radius-lg)]" />;
  if (row === null) return null;
  return <ContinueWatchingCard row={row} />;
}
