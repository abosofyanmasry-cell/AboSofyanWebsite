// ============================================================
// منطق «أكمل المشاهدة» — دالة نقية تُستخدم في لوحة الطالب وبطاقة الدورة وصفحة دوراتي
// ============================================================

import { isResumable, positionKey } from '@/lib/learning-utils';

export interface ResumeLessonLike {
  _id: string;
  title: string;
}

export interface SavedPosition {
  seconds: number;
  duration: number;
}

export interface ResumeInfo {
  /** الدرس الذي يُستكمل منه */
  lessonId?: string;
  lessonTitle?: string;
  /** ترتيب الدرس داخل الدورة (يبدأ من 1) */
  lessonNumber?: number;
  /** الثانية التي يبدأ منها الفيديو — 0 يعني من البداية */
  seconds: number;
  watchedCount: number;
  totalLessons: number;
  percent: number;
  done: boolean;
  /** هل بدأ الطالب أي شيء في هذه الدورة */
  started: boolean;
}

export function computeResume(
  lessons: ResumeLessonLike[],
  watchedIds: string[],
  lastLessonId?: string,
  positions?: Record<string, SavedPosition> | null
): ResumeInfo {
  const total = lessons.length;
  const watchedSet = new Set(watchedIds);
  const watchedCount = lessons.filter((l) => watchedSet.has(l._id)).length;
  const percent = total > 0 ? Math.round((watchedCount / total) * 100) : 0;
  const done = total > 0 && watchedCount >= total;

  const pick = (idx: number, seconds = 0): ResumeInfo => ({
    lessonId: lessons[idx]?._id,
    lessonTitle: lessons[idx]?.title,
    lessonNumber: idx >= 0 ? idx + 1 : undefined,
    seconds,
    watchedCount,
    totalLessons: total,
    percent,
    done,
    started: watchedCount > 0 || seconds > 0,
  });

  if (total === 0) return pick(-1);

  // 1) آخر درس توقف في منتصفه
  const lastIdx = lastLessonId ? lessons.findIndex((l) => l._id === lastLessonId) : -1;
  if (lastIdx >= 0 && positions) {
    const pos = positions[positionKey(lessons[lastIdx]._id)];
    if (pos && isResumable(pos.seconds, pos.duration)) {
      return pick(lastIdx, Math.floor(pos.seconds));
    }
  }

  // 2) أول درس لم يكتمل
  const firstUnwatched = lessons.findIndex((l) => !watchedSet.has(l._id));
  if (firstUnwatched >= 0) return pick(firstUnwatched);

  // 3) الدورة مكتملة: نرجع للدرس التالي لآخر درس أو لأول درس
  if (lastIdx >= 0 && lastIdx + 1 < total) return pick(lastIdx + 1);
  return pick(0);
}

/** رابط صفحة المشاهدة عند الاستكمال، مع الدرس والثانية */
export function resumeHref(slug: string, info: Pick<ResumeInfo, 'lessonId' | 'seconds'>): string {
  const base = `/courses/${slug}/watch`;
  if (!info.lessonId) return base;
  const t = info.seconds > 0 ? `&t=${Math.floor(info.seconds)}` : '';
  return `${base}?lesson=${encodeURIComponent(info.lessonId)}${t}`;
}
