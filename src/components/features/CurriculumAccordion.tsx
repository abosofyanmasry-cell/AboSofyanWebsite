'use client';

// ============================================================
// CurriculumAccordion — محتوى الدورة في صفحة الدورة.
//  • قبل الاشتراك: يعرض الدروس المجانية (قابلة للمعاينة) والدروس المقفلة 🔒
//  • بعد الاشتراك: يعرض تقدّم كل قسم ✓ وحالة كل درس (مكتمل / لم يكتمل)
//    ويفتح القسم الذي توقّف عنده الطالب مع علامة «أكمل من هنا».
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import type { CurriculumSection } from '@/types';
import { Play, Lock, Check, ChevronDown, ChevronsUpDown, ChevronsDownUp, Search, X, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { checkEnrollment } from '@/actions/invitation';
import { getMyProgress } from '@/actions/progress';

export interface CurriculumAccordionProps {
  sections: CurriculumSection[];
  courseSlug: string;
  /** معرّف الدورة (لجلب تقدّم الطالب). إن لم يُمرَّر يُعرض المحتوى بوضع «قبل الاشتراك» */
  courseId?: string;
}

/** يحوّل "15:30" أو "1:05:10" إلى ثوانٍ (يتجاهل الصيغ غير المفهومة) */
function toSeconds(duration: string): number {
  const parts = (duration || '').trim().split(':').map((p) => parseInt(p, 10));
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => Number.isNaN(n))) return 0;
  return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
}

function formatTotal(seconds: number): string {
  if (seconds <= 0) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${m} دقيقة`;
  return m === 0 ? `${h} ساعة` : `${h} ساعة و${m} دقيقة`;
}

function CurriculumAccordion({ sections, courseSlug, courseId }: CurriculumAccordionProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [query, setQuery] = useState('');
  const [enrolled, setEnrolled] = useState(false);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);
  const [lastLessonId, setLastLessonId] = useState<string | undefined>();

  // الأقسام التي تحتوي على درس مجاني تُفتح تلقائيًا ليرى الزائر المحاضرات المجانية فورًا
  const [openIds, setOpenIds] = useState<string[]>(() =>
    (sections || [])
      .filter((s) => s.lessons.some((l) => l.isPreview))
      .map((s) => s._id)
  );

  const allLessons = useMemo(() => (sections || []).flatMap((s) => s.lessons), [sections]);

  // حالة الاشتراك + التقدّم
  useEffect(() => {
    let alive = true;
    if (!session || !courseSlug) {
      setEnrolled(false);
      setWatchedIds([]);
      return;
    }
    (async () => {
      try {
        const isEnrolled = await checkEnrollment(courseSlug);
        if (!alive) return;
        setEnrolled(isEnrolled);
        if (isEnrolled && courseId) {
          const progress = await getMyProgress(courseId);
          if (!alive) return;
          setWatchedIds(progress.watchedLessonIds);
          setLastLessonId(progress.lastLessonId);
        }
      } catch {
        /* نُبقي وضع «قبل الاشتراك» */
      }
    })();
    return () => {
      alive = false;
    };
  }, [session, courseSlug, courseId]);

  // الدرس الذي يُستكمل منه: أول درس لم يُشاهد (أو التالي لآخر درس شوهد)
  const resumeLesson = useMemo(() => {
    if (!enrolled) return undefined;
    const lastIdx = lastLessonId ? allLessons.findIndex((l) => l._id === lastLessonId) : -1;
    const afterLast = lastIdx >= 0 ? allLessons[lastIdx + 1] : undefined;
    return allLessons.find((l) => !watchedIds.includes(l._id)) ?? afterLast ?? allLessons[0];
  }, [enrolled, allLessons, watchedIds, lastLessonId]);

  // بعد الاشتراك: افتح القسم الذي يحتوي درس الاستكمال فقط
  useEffect(() => {
    if (!enrolled || !resumeLesson) return;
    const sec = sections.find((s) => s.lessons.some((l) => l._id === resumeLesson._id));
    if (sec) setOpenIds([sec._id]);
  }, [enrolled, resumeLesson, sections]);

  if (!sections || sections.length === 0) return null;

  const allOpen = openIds.length === sections.length;
  const totalLessons = allLessons.length;
  const totalSeconds = allLessons.reduce((a, l) => a + toSeconds(l.duration), 0);
  const totalLabel = formatTotal(totalSeconds);
  const firstPreview = allLessons.find((l) => l.isPreview);
  const doneTotal = allLessons.filter((l) => watchedIds.includes(l._id)).length;
  const q = query.trim().toLowerCase();

  // رقم الدرس التسلسلي داخل الدورة كلها
  let runningIndex = 0;
  const indexById: Record<string, number> = {};
  sections.forEach((s) => s.lessons.forEach((l) => { indexById[l._id] = ++runningIndex; }));

  const toggle = (id: string) =>
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleAll = () => setOpenIds(allOpen ? [] : sections.map((s) => s._id));

  const goToLesson = (lessonId: string) =>
    router.push(`/courses/${courseSlug}/watch?lesson=${lessonId}`);

  // درس مقفل (قبل الاشتراك): نرجع لأعلى الصفحة حيث زر الاشتراك
  const goToLocked = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div className="panel">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-text-primary">محتوى الدورة</h2>
          <p className="mt-1 text-sm text-text-muted">
            {sections.length} أقسام · {totalLessons} درسًا
            {totalLabel && (
              <span className="mr-2 inline-flex items-center gap-1">
                · <Clock size={13} /> {totalLabel}
              </span>
            )}
            {enrolled && (
              <span className="mr-2 font-semibold text-accent-text tabular-nums">
                · أنهيت {doneTotal}/{totalLessons}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {enrolled && resumeLesson ? (
            <button
              type="button"
              onClick={() => goToLesson(resumeLesson._id)}
              className="inline-flex items-center gap-2 rounded-full bg-accent-solid px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-accent-solid-hover"
            >
              <Play size={15} /> {doneTotal === 0 ? 'ابدأ التعلم' : doneTotal >= totalLessons ? 'راجع الدورة' : 'أكمل من حيث توقفت'}
            </button>
          ) : (
            firstPreview && (
              <button
                type="button"
                onClick={() => goToLesson(firstPreview._id)}
                className="inline-flex items-center gap-2 rounded-full bg-accent-solid px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-accent-solid-hover"
              >
                <Play size={15} /> شاهد معاينة مجانية
              </button>
            )
          )}
          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-4 py-2 text-sm font-semibold text-accent-text transition-colors hover:bg-[var(--accent-soft-2)]"
          >
            {allOpen ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
            {allOpen ? 'إخفاء كل الدروس' : 'عرض كل الدروس'}
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن درس داخل الدورة..."
          className="w-full rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] py-2.5 pl-9 pr-10 text-sm text-text-primary outline-none transition-all focus:border-accent focus:ring-[3px] focus:ring-accent/20"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="مسح البحث" className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
            <X size={15} />
          </button>
        )}
      </div>

      <ol className="space-y-3">
        {sections.map((section, idx) => {
          const visibleLessons = q ? section.lessons.filter((l) => l.title.toLowerCase().includes(q)) : section.lessons;
          if (q && visibleLessons.length === 0) return null;
          const isOpen = q ? true : openIds.includes(section._id);
          const freeCount = section.lessons.filter((l) => l.isPreview).length;
          const doneCount = section.lessons.filter((l) => watchedIds.includes(l._id)).length;
          const sectionDone = enrolled && section.lessons.length > 0 && doneCount === section.lessons.length;

          return (
            <li
              key={section._id}
              className={cn(
                'overflow-hidden rounded-[var(--radius-md)] border transition-all duration-300',
                isOpen
                  ? 'border-[var(--accent-line)] bg-[var(--color-bg-default)] shadow-sm'
                  : 'border-glass-white-10 bg-[var(--color-bg-default)] hover:border-[var(--accent-line)]'
              )}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(section._id)}
                className="flex w-full items-center gap-4 p-4 text-right"
              >
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold transition-all duration-300',
                    sectionDone
                      ? 'bg-emerald-600 text-white'
                      : isOpen
                        ? 'bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-[var(--shadow-accent)]'
                        : 'bg-[var(--accent-soft)] text-accent-text'
                  )}
                >
                  {sectionDone ? <Check className="h-5 w-5" strokeWidth={3} /> : idx + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold leading-snug text-text-primary">{section.title}</span>
                  <span className="mt-1 block text-xs text-text-muted tabular-nums">
                    {section.lessons.length} دروس
                    {enrolled ? (
                      <span className={cn('font-semibold', sectionDone ? 'text-emerald-700 dark:text-emerald-300' : 'text-accent-text')}>
                        {' '}· {doneCount}/{section.lessons.length}
                      </span>
                    ) : (
                      freeCount > 0 && <span className="font-semibold text-success"> · {freeCount} مجانية</span>
                    )}
                  </span>
                </span>
                <ChevronDown
                  size={20}
                  className={cn('shrink-0 text-text-muted transition-transform duration-300', isOpen && 'rotate-180 text-accent')}
                />
              </button>

              <div
                className={cn(
                  'grid transition-all duration-300 ease-out',
                  isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                )}
              >
                <div className="min-w-0 overflow-hidden">
                  <ul className="space-y-1 border-t border-glass-white-8 px-3 pb-3 pt-3">
                    {visibleLessons.map((lesson) => {
                      const done = watchedIds.includes(lesson._id);
                      const locked = !enrolled && !lesson.isPreview;
                      const isResume = enrolled && resumeLesson?._id === lesson._id;
                      return (
                        <li key={lesson._id}>
                          <button
                            type="button"
                            onClick={() => (locked ? goToLocked() : goToLesson(lesson._id))}
                            className={cn(
                              'group flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-right transition-colors hover:bg-[var(--accent-soft)]',
                              isResume && 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent-line)]'
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              {locked ? (
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-glass-white-8 text-text-muted">
                                  <Lock className="h-3.5 w-3.5" />
                                </span>
                              ) : (
                                <span
                                  className={cn(
                                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                                    enrolled ? 'bg-[var(--accent-soft-2)] text-accent-text' : 'bg-success/15 text-success'
                                  )}
                                >
                                  <Play className="h-3.5 w-3.5" />
                                </span>
                              )}
                              <span className="w-5 shrink-0 text-center text-xs tabular-nums text-text-muted">{indexById[lesson._id]}</span>
                              <span
                                className={cn(
                                  'min-w-0 truncate text-sm',
                                  locked
                                    ? 'text-text-secondary group-hover:text-text-primary'
                                    : 'font-medium text-text-primary group-hover:text-accent-text'
                                )}
                              >
                                {lesson.title}
                              </span>
                              {!enrolled && lesson.isPreview && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                                  <Check className="h-3 w-3" /> مجاني
                                </span>
                              )}
                              {isResume && (
                                <span className="shrink-0 rounded-full bg-accent-solid px-2 py-0.5 text-[10px] font-bold text-white">
                                  أكمل من هنا
                                </span>
                              )}
                            </span>
                            <span className="flex shrink-0 items-center gap-3">
                              <span className="text-xs tabular-nums text-text-muted">{lesson.duration}</span>
                              {enrolled && (
                                <span
                                  role="img"
                                  aria-label={done ? 'مكتمل' : 'لم يكتمل'}
                                  className={cn(
                                    'grid h-5 w-5 place-items-center rounded-full border',
                                    done ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-glass-white-20 text-transparent'
                                  )}
                                >
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                </span>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export { CurriculumAccordion };
