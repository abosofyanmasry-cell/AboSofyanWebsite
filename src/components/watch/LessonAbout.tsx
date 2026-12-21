'use client';

import { CheckCircle2, Clock, Layers, PlayCircle } from 'lucide-react';
import type { Lesson } from '@/types';
import { formatClock } from '@/lib/learning-utils';

/** تبويب «نبذة»: وصف الدرس + قائمة الفصول (نقاط زمنية قابلة للضغط) */
export function LessonAbout({
  lesson,
  sectionTitle,
  isWatched,
  canSeek,
  onSeek,
}: {
  lesson: Lesson;
  sectionTitle: string;
  isWatched: boolean;
  canSeek: boolean;
  onSeek: (seconds: number) => void;
}) {
  const chapters = [...(lesson.chapters || [])].filter((c) => c.title?.trim()).sort((a, b) => a.time - b.time);
  const description = (lesson.description || '').trim();

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-glass-white-6 px-3 py-1.5 font-semibold text-text-secondary">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          {sectionTitle}
        </span>
        {lesson.duration && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-glass-white-6 px-3 py-1.5 font-semibold tabular-nums text-text-secondary">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {lesson.duration}
          </span>
        )}
        {isWatched && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            مكتمل
          </span>
        )}
      </div>

      {description ? (
        <p className="whitespace-pre-line text-sm leading-7 text-text-secondary sm:text-base sm:leading-8">{description}</p>
      ) : (
        <p className="text-sm text-text-muted">لم تُضف نبذة لهذا الدرس بعد.</p>
      )}

      {chapters.length > 0 && (
        <section aria-labelledby="chapters-heading">
          <h3 id="chapters-heading" className="mb-2 text-sm font-extrabold text-text-primary">
            محتويات الدرس
          </h3>
          <ol className="space-y-1">
            {chapters.map((c, i) => (
              <li key={`${c.time}-${i}`}>
                <button
                  type="button"
                  disabled={!canSeek}
                  onClick={() => onSeek(c.time)}
                  className="group flex w-full items-center gap-3 rounded-[var(--radius-md)] p-2.5 text-right transition-colors hover:bg-glass-white-6 disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-glass-white-8 text-xs font-bold text-text-secondary group-hover:bg-accent-solid group-hover:text-white">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-semibold text-text-primary">{c.title}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs tabular-nums text-text-muted">
                    {formatClock(c.time)}
                    {canSeek && <PlayCircle className="h-4 w-4 text-accent-text opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
