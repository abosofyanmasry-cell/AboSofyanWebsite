'use client';

// ============================================================
// LessonPlayer — مشغّل الدرس:
//  • استكمال من حيث توقفت (حفظ الموضع كل 15 ثانية + عند الإيقاف/المغادرة)
//  • تشغيل تلقائي للدرس التالي بعدّاد 5 ثوانٍ مع زر إلغاء
//  • شاشة تهنئة عند إنهاء كل قسم / الدورة كاملة
//  • فصول الفيديو (Chapters) كشرائح قابلة للضغط تحت الفيديو
// ============================================================

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Award, ChevronLeft, History, ListOrdered, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { saveLessonPosition } from '@/actions/progress';
import { toEmbedUrl } from '@/lib/utils';
import { formatClock } from '@/lib/learning-utils';
import type { Lesson } from '@/types';
import { Confetti } from './Confetti';
import { usePlayerBridge, type PlayerSnapshot } from './usePlayerBridge';

export interface LessonPlayerHandle {
  seekTo: (seconds: number, play?: boolean) => void;
  getTime: () => { seconds: number; duration: number; supported: boolean };
}

export type CompletionKind = 'lesson' | 'section' | 'course';

interface Props {
  lesson: Lesson;
  courseId: string;
  courseSlug: string;
  enrolled: boolean;
  /** الثانية التي يبدأ منها الفيديو (0 = من البداية) */
  startAt: number;
  nextLessonTitle?: string;
  /** ماذا يعني انتهاء هذا الفيديو؟ درس عادي / آخر درس في قسم / آخر درس في الدورة */
  completion: CompletionKind;
  sectionTitle: string;
  sectionLessonCount: number;
  nextSectionTitle?: string;
  /** يُستدعى عند انتهاء الفيديو لتعليم الدرس مكتملاً */
  onLessonEnded: () => void;
  /** الانتقال للدرس التالي (أو للشهادة في آخر درس) */
  onContinue: () => void;
  /** بعد احتساب اليوم في سلسلة الأيام (للتحديث الفوري للـ 🔥) */
  onActivityCounted?: () => void;
  /** يُستدعى فور حفظ موضع جديد لتحديث الحالة المحلية في الصفحة */
  onPositionSaved?: (lessonId: string, seconds: number, duration: number) => void;
}

const AUTO_NEXT_SECONDS = 5;
const SAVE_EVERY_MS = 60000; // الحفظ الفوري يتم أيضًا عند الإيقاف/الخروج/الإخفاء
const COUNT_AS_ACTIVE_AFTER_SECONDS = 60;
const RING_LEN = 2 * Math.PI * 26; // نصف القطر 26

// يرصد أول تفاعل من الزائر مع الصفحة (حركة ماوس/تمرير/لمس/ضغط مفتاح)؛
// المتصفحات لا تسمح بالتشغيل التلقائي بصوت إلا بعد تفاعل حقيقي.
function useHasUserInteracted() {
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (hasInteracted) return;
    const mark = () => setHasInteracted(true);
    const events: (keyof DocumentEventMap)[] = ['mousemove', 'mousedown', 'scroll', 'touchstart', 'keydown', 'click'];
    events.forEach((evt) => document.addEventListener(evt, mark, { passive: true, once: true }));
    return () => {
      events.forEach((evt) => document.removeEventListener(evt, mark));
    };
  }, [hasInteracted]);

  return hasInteracted;
}

function VideoPlaceholder({ lesson }: { lesson: Lesson }) {
  return (
    <div className="w-full aspect-video bg-bg-secondary rounded-[var(--radius-lg)] flex flex-col items-center justify-center gap-4">
      <Play className="w-16 h-16 text-accent/40" />
      <div className="text-center">
        <p className="text-text-primary font-semibold text-lg">{lesson.title}</p>
        <p className="text-text-muted text-sm mt-1">{lesson.duration}</p>
        <p className="text-text-muted text-sm mt-3">سيتم إضافة الفيديو قريباً</p>
      </div>
    </div>
  );
}

function AutoNextSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-glass-white-10 bg-glass-white-4 px-3 py-1.5 text-xs font-semibold text-text-secondary transition-colors hover:bg-glass-white-8"
      title="عند انتهاء الدرس ينتقل تلقائيًا للتالي بعد 5 ثوانٍ"
    >
      <span
        className={`relative inline-block h-4 w-7 rounded-full transition-colors ${
          checked ? 'bg-accent-solid' : 'bg-glass-white-20'
        }`}
        aria-hidden="true"
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
            checked ? 'right-0.5' : 'right-[14px]'
          }`}
        />
      </span>
      <span className="whitespace-nowrap">تشغيل تلقائي للتالي</span>
    </button>
  );
}

export const LessonPlayer = forwardRef<LessonPlayerHandle, Props>(function LessonPlayer(props, ref) {
  const {
    lesson,
    courseId,
    courseSlug,
    enrolled,
    startAt,
    nextLessonTitle,
    completion,
    sectionTitle,
    sectionLessonCount,
    nextSectionTitle,
  } = props;

  const hasInteracted = useHasUserInteracted();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // ── الحالة ──
  const [ended, setEnded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [countdownCancelled, setCountdownCancelled] = useState(false);
  const [resumeBanner, setResumeBanner] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [autoNext, setAutoNext] = useState(true);

  // ── مراجع ──
  const propsRef = useRef(props);
  propsRef.current = props;
  const autoNextRef = useRef(autoNext);
  autoNextRef.current = autoNext;

  // نقطة البداية تُلتقط مرة واحدة عند التحميل حتى لا تتغير أثناء المشاهدة
  const startAtRef = useRef(startAt);
  const endedHandledRef = useRef(false);
  const startConfirmedRef = useRef(false);
  const startAttemptsRef = useRef(0);
  const lastSaveAtRef = useRef(0);
  const lastSavedSecondsRef = useRef(-1);
  const lastTickRef = useRef<number | null>(null);
  const playedRef = useRef(0);
  const activityFlaggedRef = useRef(false);
  const activityPendingRef = useRef(false);

  // تفضيل التشغيل التلقائي
  useEffect(() => {
    try {
      const v = localStorage.getItem('watch:autonext');
      if (v !== null) setAutoNext(v === '1');
    } catch {
      /* ignore */
    }
  }, []);
  const changeAutoNext = (v: boolean) => {
    setAutoNext(v);
    try {
      localStorage.setItem('watch:autonext', v ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  // ── رابط التشغيل (يبدأ about:blank حتى أول تفاعل لتسمح المتصفحات بالصوت) ──
  const src = useMemo(() => {
    if (!lesson.videoUrl || !hasInteracted) return 'about:blank';
    const embed = toEmbedUrl(lesson.videoUrl);
    try {
      const u = new URL(embed);
      u.searchParams.set('autoplay', 'true');
      u.searchParams.set('muted', 'false');
      return u.toString();
    } catch {
      return `${embed}${embed.includes('?') ? '&' : '?'}autoplay=true&muted=false`;
    }
  }, [lesson.videoUrl, hasInteracted]);
  const active = src !== 'about:blank';

  // ── حفظ الموضع ──
  const savePosition = useCallback(
    (snap: PlayerSnapshot, opts?: { reset?: boolean }) => {
      const p = propsRef.current;
      if (!p.enrolled) return;
      const seconds = opts?.reset ? 0 : snap.seconds;
      if (!opts?.reset && (snap.duration <= 0 || seconds < 3)) return;

      const countActivity = activityPendingRef.current && !activityFlaggedRef.current;
      lastSaveAtRef.current = Date.now();
      lastSavedSecondsRef.current = seconds;
      p.onPositionSaved?.(p.lesson._id, seconds, snap.duration);

      saveLessonPosition(p.courseId, p.courseSlug, p.lesson._id, seconds, snap.duration, countActivity)
        .then((res) => {
          if (countActivity && res.success) {
            activityFlaggedRef.current = true;
            activityPendingRef.current = false;
            propsRef.current.onActivityCounted?.();
          }
        })
        .catch(() => {});
    },
    []
  );

  // ── تطبيق نقطة البداية (استكمال/رابط وقت) ──
  const bridgeRef = useRef<ReturnType<typeof usePlayerBridge> | null>(null);

  const applyStart = useCallback(
    (snap?: PlayerSnapshot) => {
      const target = startAtRef.current;
      if (target <= 0 || startConfirmedRef.current) return;

      if (snap && snap.seconds >= target - 3) {
        startConfirmedRef.current = true;
        return;
      }
      if (startAttemptsRef.current >= 4) {
        startConfirmedRef.current = true;
        return;
      }
      startAttemptsRef.current += 1;
      bridgeRef.current?.seek(target);
      if (startAttemptsRef.current === 1) setResumeBanner(target);
    },
    []
  );

  const bridge = usePlayerBridge({
    iframeRef,
    active,
    resetKey: lesson._id,
    onReady: () => applyStart(),
    onPlay: () => applyStart(bridgeRef.current?.getSnapshot()),
    onTimeUpdate: (snap) => {
      const whole = Math.floor(snap.seconds);
      setCurrentTime((prev) => (prev === whole ? prev : whole));

      applyStart(snap);

      // مجموع وقت المشاهدة الفعلي (يتجاهل القفزات عند التقديم)
      if (lastTickRef.current !== null) {
        const delta = snap.seconds - lastTickRef.current;
        if (delta > 0 && delta <= 2.5) playedRef.current += delta;
      }
      lastTickRef.current = snap.seconds;

      if (endedHandledRef.current) return;

      if (playedRef.current >= COUNT_AS_ACTIVE_AFTER_SECONDS && !activityFlaggedRef.current) {
        activityPendingRef.current = true;
        savePosition(snap);
        return;
      }
      if (Date.now() - lastSaveAtRef.current >= SAVE_EVERY_MS) savePosition(snap);
    },
    onPause: () => {
      if (endedHandledRef.current) return;
      savePosition(bridgeRef.current?.getSnapshot() ?? { seconds: 0, duration: 0 });
    },
    onEnded: () => {
      if (endedHandledRef.current) return;
      endedHandledRef.current = true;
      const snap = bridgeRef.current?.getSnapshot() ?? { seconds: 0, duration: 0 };
      // الدرس انتهى: نصفّر موضع الاستكمال حتى لا يبدأ من آخر ثانية
      savePosition(snap, { reset: true });
      setEnded(true);
      setDismissed(false);
      propsRef.current.onLessonEnded();
      if (
        propsRef.current.completion === 'lesson' &&
        propsRef.current.nextLessonTitle &&
        propsRef.current.enrolled &&
        autoNextRef.current
      ) {
        setCountdownCancelled(false);
        setCountdown(AUTO_NEXT_SECONDS);
      }
    },
  });
  bridgeRef.current = bridge;

  // ── حفظ عند مغادرة الصفحة/تغيير الدرس/إخفاء التبويب ──
  useEffect(() => {
    const flush = () => {
      if (endedHandledRef.current) return;
      const snap = bridgeRef.current?.getSnapshot();
      if (!snap) return;
      if (Math.abs(snap.seconds - lastSavedSecondsRef.current) < 2) return;
      savePosition(snap);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [savePosition]);

  // ── العدّاد التنازلي ──
  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      propsRef.current.onContinue();
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [countdown]);

  // لافتة «تم استئناف الدرس» تختفي تلقائيًا
  useEffect(() => {
    if (resumeBanner === null) return;
    const t = window.setTimeout(() => setResumeBanner(null), 8000);
    return () => window.clearTimeout(t);
  }, [resumeBanner]);

  // ── التحكم من الخارج (ملاحظات/فصول) ──
  const statusRef = useRef(bridge.status);
  statusRef.current = bridge.status;
  useImperativeHandle(
    ref,
    () => ({
      seekTo: (seconds, play = true) => {
        setEnded(false);
        setCountdown(null);
        endedHandledRef.current = false;
        bridgeRef.current?.seek(seconds, play);
        setCurrentTime(Math.floor(seconds));
      },
      getTime: () => ({
        ...(bridgeRef.current?.getSnapshot() ?? { seconds: 0, duration: 0 }),
        supported: statusRef.current !== 'unsupported',
      }),
    }),
    []
  );

  const replay = () => {
    endedHandledRef.current = false;
    lastTickRef.current = null;
    setEnded(false);
    setCountdown(null);
    bridge.seek(0, true);
  };

  const cancelCountdown = () => {
    setCountdown(null);
    setCountdownCancelled(true);
  };

  // ── الفصول ──
  const chapters = useMemo(
    () => [...(lesson.chapters || [])].filter((c) => c.title?.trim()).sort((a, b) => a.time - b.time),
    [lesson.chapters]
  );
  const activeChapter = useMemo(() => {
    let idx = -1;
    chapters.forEach((c, i) => {
      if (c.time <= currentTime + 0.5) idx = i;
    });
    return idx;
  }, [chapters, currentTime]);

  const chipsRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const box = chipsRef.current;
    const chip = chipRefs.current[activeChapter];
    if (!box || !chip) return;
    // تمرير أفقي داخل الشريط فقط (بدون تحريك الصفحة رأسيًا)
    const target = chip.offsetLeft - box.clientWidth / 2 + chip.clientWidth / 2;
    box.scrollTo({ left: target, behavior: 'smooth' });
  }, [activeChapter]);

  if (!lesson.videoUrl) return <VideoPlaceholder lesson={lesson} />;

  const showChapters = chapters.length > 0 && bridge.status !== 'unsupported';
  const showOverlay = enrolled && ended && !dismissed && (completion !== 'lesson' || !!nextLessonTitle);
  const resumeLabel = resumeBanner !== null ? formatClock(resumeBanner) : '';

  return (
    <div>
      <div className="relative w-full aspect-video rounded-[var(--radius-lg)] overflow-hidden bg-black">
        <iframe
          ref={iframeRef}
          key={lesson._id}
          src={src}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title={lesson.title}
          onLoad={bridge.handleIframeLoad}
        />

        {/* لافتة الاستكمال */}
        {resumeBanner !== null && !showOverlay && (
          <div className="pop-in absolute right-2 top-2 z-10 flex max-w-[calc(100%-1rem)] items-center gap-2 rounded-full border border-white/15 bg-black/70 py-1.5 pe-2 ps-3 text-xs text-white shadow-lg backdrop-blur-md sm:right-3 sm:top-3">
            <History className="h-4 w-4 shrink-0 text-accent-300" aria-hidden="true" />
            <span className="truncate">
              استأنفنا من <b className="tabular-nums">{resumeLabel}</b>
            </span>
            <button
              type="button"
              onClick={() => {
                bridge.seek(0, true);
                setResumeBanner(null);
              }}
              className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25"
            >
              من البداية
            </button>
            <button
              type="button"
              onClick={() => setResumeBanner(null)}
              aria-label="إغلاق"
              className="shrink-0 rounded-full p-1 hover:bg-white/15"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* شاشة نهاية الدرس */}
        {showOverlay && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-gradient-to-b from-black/80 via-black/85 to-black/90 p-3 text-white backdrop-blur-sm sm:p-6"
            role="dialog"
            aria-live="polite"
            aria-label={completion === 'lesson' ? 'الدرس التالي' : 'تهنئة'}
          >
            {completion !== 'lesson' && <Confetti />}

            <button
              type="button"
              onClick={() => {
                setDismissed(true);
                cancelCountdown();
              }}
              aria-label="إغلاق"
              className="absolute left-2 top-2 rounded-full bg-white/10 p-1.5 hover:bg-white/20 sm:left-3 sm:top-3"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pop-in relative z-10 flex max-h-full w-full max-w-md flex-col items-center gap-2 overflow-y-auto text-center sm:gap-3">
              {completion === 'lesson' ? (
                <>
                  <p className="text-[11px] font-semibold text-white/70 sm:text-xs">أحسنت! أنهيت الدرس ✅</p>
                  <p className="text-[11px] text-white/60 sm:text-xs">الدرس التالي</p>
                  <h3 className="line-clamp-2 text-sm font-extrabold leading-snug sm:text-lg">{nextLessonTitle}</h3>

                  {countdown !== null ? (
                    <div className="relative grid h-12 w-12 place-items-center sm:h-16 sm:w-16" aria-label={`يبدأ بعد ${countdown} ثوانٍ`}>
                      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" aria-hidden="true">
                        <circle cx="30" cy="30" r="26" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="4" />
                        <circle
                          key={lesson._id}
                          cx="30"
                          cy="30"
                          r="26"
                          fill="none"
                          stroke="var(--color-orange-400)"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={RING_LEN}
                          style={
                            {
                              '--ring-len': RING_LEN,
                              animation: `countdown-ring ${AUTO_NEXT_SECONDS}s linear forwards`,
                            } as React.CSSProperties
                          }
                        />
                      </svg>
                      <span className="text-lg font-black tabular-nums sm:text-2xl">{countdown}</span>
                    </div>
                  ) : countdownCancelled ? (
                    <p className="text-[11px] text-white/60 sm:text-xs">تم إلغاء التشغيل التلقائي</p>
                  ) : null}

                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCountdown(null);
                        props.onContinue();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-accent-solid px-4 text-sm font-bold text-white hover:bg-accent-solid-hover sm:h-10 sm:px-5"
                    >
                      <Play className="h-4 w-4" />
                      {countdown !== null ? 'تشغيل الآن' : 'الدرس التالي'}
                    </button>
                    {countdown !== null && (
                      <button
                        type="button"
                        onClick={cancelCountdown}
                        className="inline-flex h-9 items-center rounded-[var(--radius-md)] border border-white/25 px-4 text-sm font-semibold hover:bg-white/10 sm:h-10"
                      >
                        إلغاء
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={replay}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white sm:h-10"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      إعادة المشاهدة
                    </button>
                  </div>
                </>
              ) : completion === 'section' ? (
                <>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-accent-400 to-accent-600 text-white shadow-lg sm:h-14 sm:w-14">
                    <Trophy className="h-5 w-5 sm:h-7 sm:w-7" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-black leading-snug sm:text-2xl">أحسنت! أنهيت قسمًا كاملًا 🎉</h3>
                  <p className="line-clamp-2 text-xs text-white/80 sm:text-sm">
                    «{sectionTitle}» — {sectionLessonCount} {sectionLessonCount > 2 && sectionLessonCount < 11 ? 'دروس' : 'درس'} مكتملة
                  </p>
                  {nextSectionTitle && (
                    <p className="line-clamp-1 text-[11px] text-white/60 sm:text-xs">القسم التالي: {nextSectionTitle}</p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={props.onContinue}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-accent-solid px-4 text-sm font-bold text-white hover:bg-accent-solid-hover sm:h-10 sm:px-5"
                    >
                      ابدأ القسم التالي
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={replay}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white sm:h-10"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      إعادة المشاهدة
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white shadow-lg sm:h-14 sm:w-14">
                    <Award className="h-5 w-5 sm:h-7 sm:w-7" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-black leading-snug sm:text-2xl">مبارك! أنهيت الدورة بالكامل 🏆</h3>
                  <p className="text-xs text-white/80 sm:text-sm">شهادتك جاهزة بانتظارك</p>
                  <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={props.onContinue}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 sm:h-10 sm:px-5"
                    >
                      <Award className="h-4 w-4" />
                      احصل على شهادتك
                    </button>
                    <button
                      type="button"
                      onClick={replay}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white sm:h-10"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      إعادة المشاهدة
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* شريط تحت الفيديو: الفصول + مفتاح التشغيل التلقائي */}
      {(showChapters || enrolled) && (
        <div className="mt-3 flex items-center gap-2">
          {showChapters ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="hidden shrink-0 items-center gap-1 text-xs font-bold text-text-muted sm:inline-flex">
                <ListOrdered className="h-4 w-4" aria-hidden="true" />
                الفصول
              </span>
              <div
                ref={chipsRef}
                role="list"
                aria-label="فصول الفيديو"
                className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 thin-scrollbar"
              >
                {chapters.map((c, i) => {
                  const isActive = i === activeChapter;
                  return (
                    <button
                      key={`${c.time}-${i}`}
                      ref={(el) => {
                        chipRefs.current[i] = el;
                      }}
                      role="listitem"
                      type="button"
                      onClick={() => bridge.seek(c.time, true)}
                      aria-current={isActive ? 'true' : undefined}
                      title={c.title}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-accent-text'
                          : 'border-glass-white-10 bg-glass-white-4 text-text-secondary hover:bg-glass-white-8'
                      }`}
                    >
                      <span className="tabular-nums text-[11px] opacity-80">{formatClock(c.time)}</span>
                      <span className="max-w-[10rem] truncate">{c.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1" />
          )}
          {enrolled && <AutoNextSwitch checked={autoNext} onChange={changeAutoNext} />}
        </div>
      )}
    </div>
  );
});
