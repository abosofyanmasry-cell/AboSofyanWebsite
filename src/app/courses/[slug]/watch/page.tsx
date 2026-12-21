'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getCourseBySlug } from '@/lib/mock-data';
import { checkEnrollment } from '@/actions/invitation';
import {
  getMyProgress,
  markLessonWatched,
  getMyLearningStreak,
  type LearningStreakData,
} from '@/actions/progress';
import { hasRatedCourse } from '@/actions/course-feedback';
import { getQuizForLesson } from '@/actions/quiz';
import { getMyCourseNotes, type LessonNoteDTO } from '@/actions/lesson-notes';
import { Skeleton, useToast } from '@/components/ui';
import { downloadCertificatePdf } from '@/lib/certificate';
import { LessonQuiz } from '@/components/quiz/LessonQuiz';
import { CourseRatingModal } from '@/components/features/CourseRatingModal';
import { isCurrentUserStaff } from '@/actions/site-content';
import { LessonPlayer, type CompletionKind, type LessonPlayerHandle } from '@/components/watch/LessonPlayer';
import { CourseProgressCard } from '@/components/watch/CourseProgressCard';
import { LessonTabs, type LessonTabDef } from '@/components/watch/LessonTabs';
import { LessonAbout } from '@/components/watch/LessonAbout';
import { LessonResources } from '@/components/watch/LessonResources';
import { LessonNotes } from '@/components/watch/LessonNotes';
import { LessonQnA } from '@/components/watch/LessonQnA';
import { isResumable, parseDurationToSeconds, positionKey } from '@/lib/learning-utils';
import {
  Play, X, CheckCircle2, ChevronLeft, ChevronRight, ChevronDown, Lock, Check,
  Download, Award, MessageCircle, Search, Loader2,
  Info, FolderOpen, NotebookPen, MessageCircleQuestion, ListChecks,
  PanelRightClose, PanelRightOpen, ListTree, Flame,
} from 'lucide-react';
import type { Course, Lesson } from '@/types';

function LessonItem({
  lesson,
  isActive,
  isLocked,
  isWatched,
  onClick,
  itemRef,
}: {
  lesson: Lesson;
  isActive: boolean;
  isLocked: boolean;
  isWatched: boolean;
  onClick: () => void;
  itemRef?: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={itemRef}
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={`w-full flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-right transition-colors ${
        isActive
          ? 'bg-[var(--accent-soft-2)] ring-1 ring-[var(--accent-line)]'
          : isLocked
            ? 'opacity-60 hover:bg-glass-white-4'
            : 'hover:bg-glass-white-6'
      }`}
    >
      <span
        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
          isActive ? 'bg-accent-solid text-white' : 'bg-glass-white-8 text-text-secondary'
        }`}
        title="فيديو"
      >
        <Play className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block text-sm leading-snug line-clamp-2 ${
            isActive ? 'font-bold text-accent-text' : 'text-text-primary'
          }`}
        >
          {lesson.order}. {lesson.title}
        </span>
        <span className="mt-0.5 flex items-center gap-2 text-[11px] text-text-muted tabular-nums">
          {lesson.duration}
          {lesson.isPreview && !isWatched && (
            <span className="rounded-full bg-success/15 px-1.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
              مجاني
            </span>
          )}
        </span>
      </span>
      <span
        role="img"
        aria-label={isLocked ? 'مغلق' : isWatched ? 'مكتمل' : 'لم يكتمل'}
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border ${
          isWatched
            ? 'border-emerald-600 bg-emerald-600 text-white'
            : isLocked
              ? 'border-transparent text-text-muted'
              : 'border-glass-white-20 text-transparent'
        }`}
      >
        {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
    </button>
  );
}

export default function WatchCoursePage({
  params,
}: {
  params: { slug: string };
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [enrolled, setEnrolled] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  // سطح المكتب: الشريط الجانبي مفتوح/مطوي (يُحفظ) — الجوال: درج منبثق
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showStreak, setShowStreak] = useState(false);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  // نافذة تقييم الدورة السريعة — بتظهر بعد إنهاء أي درس فيها
  const [ratingModalLesson, setRatingModalLesson] = useState<{ id: string; title: string } | null>(null);
  // هل الطالب قيّم الدورة دي قبل كده بأي طريقة (تقييم سريع أو مراجعة رسمية)؟ لو آه، ما تظهرش النافذة تاني
  const [alreadyRatedCourse, setAlreadyRatedCourse] = useState(false);

  // ── واجهة المشاهدة المحسّنة ──
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [markingDone, setMarkingDone] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  // ── استكمال المشاهدة / الملاحظات / التبويبات / السلسلة ──
  const [positions, setPositions] = useState<Record<string, { seconds: number; duration: number }>>({});
  const [notes, setNotes] = useState<LessonNoteDTO[]>([]);
  const [streak, setStreak] = useState<LearningStreakData | null>(null);
  const [hasQuiz, setHasQuiz] = useState(false);
  const [activeTab, setActiveTab] = useState('about');
  const [mountedTabs, setMountedTabs] = useState<Record<string, boolean>>({ about: true });
  const playerRef = useRef<LessonPlayerHandle>(null);
  const { toast } = useToast();
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const navRef = useRef<{ next: () => void; prev: () => void } | null>(null);

  const selectedLessonId = searchParams.get('lesson') || '';

  // تذكّر حالة الشريط الجانبي على سطح المكتب
  useEffect(() => {
    try {
      if (localStorage.getItem('watch:side') === 'closed') setSidebarOpen(false);
    } catch {
      /* ignore */
    }
  }, []);
  const toggleSidebar = () =>
    setSidebarOpen((v) => {
      try {
        localStorage.setItem('watch:side', v ? 'closed' : 'open');
      } catch {
        /* ignore */
      }
      return !v;
    });

  useEffect(() => {
    async function load() {
      const c = await getCourseBySlug(params.slug);
      setCourse(c);
      let canTrack = false;

      if (status === 'authenticated') {
        const isEnrolled = await checkEnrollment(params.slug);
        setEnrolled(isEnrolled);
        canTrack = isEnrolled;
        if (isEnrolled && c) {
          const rated = await hasRatedCourse(c._id);
          setAlreadyRatedCourse(rated);
        }
      } else if (status === 'unauthenticated') {
        setEnrolled(false);
      }

      if (status === 'authenticated') {
        const staff = await isCurrentUserStaff();
        setIsAdmin(staff);
        // المدراء والمشرفون لهم صلاحية الدخول الكاملة لكل الدورات حتى لو لم
        // يكونوا مسجّلين فيها فعليًا
        if (staff) {
          setEnrolled(true);
          canTrack = true;
        }
      }

      // التقدم + مواضع التوقف قبل إظهار المشغّل، ليبدأ الفيديو من المكان الصحيح
      if (canTrack && c) {
        const progress = await getMyProgress(c._id);
        setWatchedIds(progress.watchedLessonIds);
        setPositions(progress.positions ?? {});
      }

      setLoading(false);
    }
    load();
  }, [params.slug, status]);

  // ملاحظات الطالب + سلسلة الأيام (بعد معرفة أنه مسجّل)
  const courseId = course?._id;
  useEffect(() => {
    if (!enrolled || !courseId) return;
    getMyCourseNotes(courseId).then(setNotes);
    getMyLearningStreak().then(setStreak);
  }, [enrolled, courseId]);

  // Flatten all lessons with section info (computed before any early returns)
  const allLessons: (Lesson & { sectionTitle: string; sectionId: string })[] = useMemo(
    () =>
      course
        ? course.curriculum.flatMap((section) =>
            section.lessons.map((lesson) => ({
              ...lesson,
              sectionTitle: section.title,
              sectionId: section._id,
            }))
          )
        : [],
    [course]
  );

  // معرّف الدرس الحالي مبكرًا (قبل أي return) لاستخدامه في الـ hooks
  const earlyLessonId = (
    allLessons.find((l) => l._id === selectedLessonId) ||
    (!enrolled ? allLessons.find((l) => l.isPreview) ?? allLessons[0] : allLessons[0])
  )?._id;

  // هل للدرس اختبار؟ (لإظهار تبويب «اختبار» فقط عند وجوده)
  useEffect(() => {
    let alive = true;
    setHasQuiz(false);
    if (!earlyLessonId) return;
    getQuizForLesson(earlyLessonId)
      .then((q) => alive && setHasQuiz(!!q))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [earlyLessonId]);

  // عند تغيير الدرس: ارجع لأعلى الصفحة وأظهر الدرس النشط في القائمة الجانبية
  useEffect(() => {
    if (loading) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const el = selectedLessonId ? itemRefs.current[selectedLessonId] : null;
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [selectedLessonId, loading]);

  // اختصارات لوحة المفاتيح: ← التالي، → السابق (الواجهة عربية RTL)
  const onKey = useCallback((e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') navRef.current?.next();
    else if (e.key === 'ArrowRight') navRef.current?.prev();
  }, []);
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onKey]);

  if (loading || status === 'loading') {
    return (
      <main className="section py-8">
        <div className="container">
          <Skeleton variant="rectangular" className="h-8 w-64 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Skeleton variant="rectangular" className="aspect-video rounded-[var(--radius-lg)]" />
            </div>
            <div>
              <Skeleton variant="rectangular" className="h-96 rounded-[var(--radius-lg)]" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="section py-8">
        <div className="container text-center text-text-secondary">الدورة غير موجودة</div>
      </main>
    );
  }

  // Default to first lesson, or first preview if user is not enrolled
  const fallbackLesson =
    !enrolled ? (allLessons.find((l) => l.isPreview) ?? allLessons[0]) : allLessons[0];

  const currentLesson = allLessons.find((l) => l._id === selectedLessonId) || fallbackLesson;

  // Access check: non-enrolled users can only watch preview lessons
  const hasAccess = enrolled || currentLesson.isPreview;

  if (!hasAccess) {
    return (
      <main className="section py-8">
        <div className="container text-center">
          <Lock className="w-12 h-12 text-text-muted mx-auto mb-4" />
          <p className="text-text-secondary mb-2 text-lg">هذا الدرس غير متاح للمعاينة</p>
          <p className="text-text-muted text-sm mb-6">
            سجل في الدورة أو فعّل كود الدعوة لمشاهدة جميع الدروس
          </p>
          <button
            onClick={() => router.push(`/courses/${params.slug}`)}
            className="text-accent-text font-semibold hover:underline"
          >
            العودة إلى صفحة الدورة
          </button>
        </div>
      </main>
    );
  }

  const currentIndex = allLessons.findIndex((l) => l._id === currentLesson._id);
  const nextLesson = currentIndex >= 0 ? allLessons[currentIndex + 1] : undefined;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : undefined;

  const totalLessons = allLessons.length;
  const watchedCount = allLessons.filter((l) => watchedIds.includes(l._id)).length;
  const percent = totalLessons > 0 ? Math.round((watchedCount / totalLessons) * 100) : 0;
  const isCurrentWatched = watchedIds.includes(currentLesson._id);

  // ── استكمال المشاهدة: وقت البداية = رابط ?t= أولًا، ثم آخر موضع محفوظ ──
  const tParam = Number(searchParams.get('t'));
  const savedPos = positions[positionKey(currentLesson._id)];
  const startAt =
    Number.isFinite(tParam) && tParam > 0
      ? Math.floor(tParam)
      : enrolled && savedPos && isResumable(savedPos.seconds, savedPos.duration)
        ? Math.floor(savedPos.seconds)
        : 0;

  // ── ماذا يعني انتهاء هذا الدرس؟ (عادي / نهاية قسم / نهاية الدورة) ──
  const currentSection = course.curriculum.find((sec) => sec._id === currentLesson.sectionId);
  const sectionAllDone = !!currentSection &&
    currentSection.lessons.every((l) => l._id === currentLesson._id || watchedIds.includes(l._id));
  const courseAllDone = allLessons.every((l) => l._id === currentLesson._id || watchedIds.includes(l._id));
  const completionKind: CompletionKind = !nextLesson
    ? courseAllDone ? 'course' : 'lesson'
    : nextLesson.sectionId !== currentLesson.sectionId && sectionAllDone ? 'section' : 'lesson';

  // مجموع مدد الدروس غير المكتملة (للمدة المتبقية)
  const remainingSeconds = allLessons
    .filter((l) => !watchedIds.includes(l._id))
    .reduce((sum, l) => sum + parseDurationToSeconds(l.duration), 0);

  const goToLesson = (lessonId: string) => {
    const target = allLessons.find((l) => l._id === lessonId);
    if (!target) return;
    if (!enrolled && !target.isPreview) {
      router.push(`/courses/${params.slug}`);
      return;
    }
    router.push(`/courses/${params.slug}/watch?lesson=${lessonId}`);
  };

  const handleLessonClick = (lessonId: string) => {
    goToLesson(lessonId);
    setDrawerOpen(false);
  };

  const handleNext = async () => {
    if (enrolled) {
      const result = await markLessonWatched(course._id, params.slug, currentLesson._id);
      if (result.success) {
        setWatchedIds((prev) => (prev.includes(currentLesson._id) ? prev : [...prev, currentLesson._id]));
        // نافذة التقييم تظهر مرتين فقط لكل دورة: بعد الدرس الأوسط، وبعد آخر درس
        // (تشمل المدير/المشرف أيضًا)، إلا لو كان قيّم الدورة دي قبل كده بأي طريقة
        const middleIndex = Math.floor((totalLessons - 1) / 2);
        const isMilestoneLesson =
          currentIndex === middleIndex || currentIndex === totalLessons - 1;
        if (!alreadyRatedCourse && isMilestoneLesson) {
          setRatingModalLesson({ id: currentLesson._id, title: currentLesson.title });
          return; // نستنى المستخدم يقفل النافذة أو يقيّم قبل ما ننتقل للدرس التالي
        }
      }
    }
    if (nextLesson) {
      goToLesson(nextLesson._id);
    } else if (enrolled) {
      // آخر درس في الدورة: إنهاء الدورة والانتقال إلى صفحة الشهادة
      router.push(`/courses/${params.slug}/certificate`);
    }
  };

  const handlePrev = () => {
    if (prevLesson) goToLesson(prevLesson._id);
  };

  // تعليم الدرس كمكتمل بدون الانتقال للدرس التالي
  const handleMarkDone = async () => {
    if (!enrolled || isCurrentWatched || markingDone) return;
    setMarkingDone(true);
    const result = await markLessonWatched(course._id, params.slug, currentLesson._id);
    if (result.success) {
      setWatchedIds((prev) => (prev.includes(currentLesson._id) ? prev : [...prev, currentLesson._id]));
    }
    setMarkingDone(false);
  };

  // انتهى الفيديو: نعلّم الدرس مكتملًا تلقائيًا ونحدّث سلسلة الأيام
  const handleLessonEnded = async () => {
    if (!enrolled) return;
    const lessonId = currentLesson._id;
    const result = await markLessonWatched(course._id, params.slug, lessonId);
    if (result.success) {
      setWatchedIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
      getMyLearningStreak().then(setStreak);
    }
  };

  const handlePositionSaved = (lessonId: string, seconds: number, duration: number) => {
    setPositions((prev) => ({ ...prev, [positionKey(lessonId)]: { seconds, duration } }));
  };

  const handleTabChange = (id: string) => {
    setActiveTab(id);
    setMountedTabs((m) => (m[id] ? m : { ...m, [id]: true }));
  };

  const seekHere = (seconds: number) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    playerRef.current?.seekTo(seconds, true);
  };

  const goToLessonAt = (lessonId: string, seconds: number | null) => {
    router.push(
      `/courses/${params.slug}/watch?lesson=${lessonId}${seconds !== null ? `&t=${Math.floor(seconds)}` : ''}`
    );
  };

  const notesHere = notes.filter((n) => n.lessonId === currentLesson._id).length;
  const lessonResources = currentLesson.resources || [];
  const tabs: LessonTabDef[] = [
    { id: 'about', label: 'نبذة', icon: <Info /> },
    { id: 'resources', label: 'الموارد', icon: <FolderOpen />, count: lessonResources.length },
    { id: 'notes', label: 'ملاحظاتي', icon: <NotebookPen />, count: notesHere },
    { id: 'qna', label: 'أسئلة وأجوبة', icon: <MessageCircleQuestion /> },
    ...(hasQuiz ? [{ id: 'quiz', label: 'اختبار', icon: <ListChecks /> }] : []),
  ];
  const tab = tabs.some((t) => t.id === activeTab) ? activeTab : 'about';

  // الدورة مكتملة = الطالب مسجّل وشاهد كل الدروس → يظهر زر تحميل الشهادة
  const courseCompleted =
    !!enrolled && totalLessons > 0 && allLessons.every((l) => watchedIds.includes(l._id));

  // يجلب أحدث بيانات التقدّم (تاريخ الإتمام ومفتاح الشهادة) ثم ينزّل الشهادة مباشرة
  const handleDownloadCertificate = async () => {
    if (downloadingCert || !courseCompleted) return;
    setDownloadingCert(true);
    try {
      const progress = await getMyProgress(course._id);
      await downloadCertificatePdf({
        studentName: (session?.user?.name || 'الطالب').trim(),
        courseTitle: course.title.trim(),
        completedAt: progress.completedAt ?? new Date(),
        certificateCode: progress.certificateCode ?? null,
      });
    } catch (err) {
      console.error('[watch] certificate download failed:', err);
      toast('حدث خطأ أثناء تجهيز الشهادة، برجاء المحاولة مرة أخرى', 'error');
    } finally {
      setDownloadingCert(false);
    }
  };

  navRef.current = {
    next: () => {
      if (nextLesson || enrolled) handleNext();
    },
    prev: handlePrev,
  };

  const closeRatingModal = () => {
    setRatingModalLesson(null);
    if (nextLesson) {
      goToLesson(nextLesson._id);
    } else if (enrolled) {
      router.push(`/courses/${params.slug}/certificate`);
    }
  };

  const q = query.trim().toLowerCase();
  const sectionsToShow = course.curriculum
    .map((section, idx) => ({
      section,
      idx,
      lessons: q ? section.lessons.filter((l) => l.title.toLowerCase().includes(q)) : section.lessons,
    }))
    .filter((x) => x.lessons.length > 0);

  // القسم الحالي مفتوح افتراضيًا؛ باقي الأقسام مطوية حتى يفتحها الطالب
  const isSectionOpen = (sectionId: string, hasActive: boolean) =>
    q ? true : sectionId in collapsed ? !collapsed[sectionId] : hasActive;

  // ───────────── محتوى الشريط الجانبي (يُستخدم في سطح المكتب والدرج على الجوال) ─────────────
  const sidebarBody = (
    <>
      <div className="space-y-3 border-b border-glass-white-10 p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/courses/${params.slug}`}
            className="line-clamp-2 text-sm font-extrabold leading-snug text-text-primary hover:text-accent-text"
          >
            {course.title}
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="hidden shrink-0 rounded-md p-1.5 text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-text-primary lg:inline-flex"
            aria-label="طيّ محتوى الدورة"
            title="طيّ محتوى الدورة"
          >
            <PanelRightClose className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="shrink-0 rounded-md p-1.5 text-text-secondary hover:bg-glass-white-8 lg:hidden"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {enrolled ? (
          <div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-glass-white-10"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <div
                className="h-full rounded-full bg-gradient-to-l from-accent-500 to-accent-700 transition-all duration-700"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-text-secondary">
              <span className="tabular-nums">
                {percent}% مكتمل · {watchedCount}/{totalLessons} درس
              </span>
              <button
                type="button"
                onClick={() => setShowStreak((v) => !v)}
                aria-expanded={showStreak}
                className="inline-flex items-center gap-1 font-semibold text-accent-text hover:underline"
              >
                <Flame className="h-3.5 w-3.5" />
                نشاطي
              </button>
            </div>
            {showStreak && (
              <div className="mt-3">
                <CourseProgressCard
                  percent={percent}
                  watchedCount={watchedCount}
                  totalLessons={totalLessons}
                  remainingSeconds={remainingSeconds}
                  streak={streak}
                />
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-text-muted">
            {course.curriculum.length} أقسام · {totalLessons} درسًا — المتاح لك الآن الدروس المجانية فقط
          </p>
        )}

        <div className="relative">
          <Search size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في الدروس..."
            className="w-full rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] py-2 pl-8 pr-9 text-sm text-text-primary outline-none focus:border-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
              aria-label="مسح البحث"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <ol className="thin-scrollbar min-h-0 flex-1 space-y-1.5 overflow-y-auto p-3">
        {sectionsToShow.length === 0 && (
          <li className="py-8 text-center text-sm text-text-muted">لا توجد دروس مطابقة للبحث</li>
        )}
        {sectionsToShow.map(({ section, idx, lessons }) => {
          const done = section.lessons.filter((l) => watchedIds.includes(l._id)).length;
          const allDone = enrolled && done === section.lessons.length && section.lessons.length > 0;
          const hasActive = section.lessons.some((l) => l._id === currentLesson._id);
          const open = isSectionOpen(section._id, hasActive);
          return (
            <li
              key={section._id}
              className={`overflow-hidden rounded-[var(--radius-md)] border bg-[var(--color-bg-default)] ${
                hasActive ? 'border-[var(--accent-line)]' : 'border-glass-white-8'
              }`}
            >
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setCollapsed((c) => ({ ...c, [section._id]: open }))}
                className="flex w-full items-center gap-3 p-3 text-right transition-colors hover:bg-glass-white-4"
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold ${
                    allDone
                      ? 'bg-emerald-600 text-white'
                      : hasActive
                        ? 'bg-accent-solid text-white'
                        : 'bg-[var(--accent-soft)] text-accent-text'
                  }`}
                >
                  {allDone ? <Check className="h-4 w-4" strokeWidth={3} /> : idx + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-snug text-text-primary">{section.title}</span>
                  <span className="mt-0.5 block text-xs text-text-muted tabular-nums">
                    {section.lessons.length} دروس{enrolled ? ` · ${done}/${section.lessons.length}` : ''}
                  </span>
                </span>
                <ChevronDown
                  size={18}
                  className={`shrink-0 text-text-muted transition-transform ${open ? 'rotate-180' : ''}`}
                />
              </button>
              {open && (
                <ol className="space-y-0.5 border-t border-glass-white-8 p-2">
                  {lessons.map((lesson) => (
                    <li key={lesson._id}>
                      <LessonItem
                        lesson={lesson}
                        isActive={lesson._id === currentLesson._id}
                        isLocked={!enrolled && !lesson.isPreview}
                        isWatched={watchedIds.includes(lesson._id)}
                        onClick={() => handleLessonClick(lesson._id)}
                        itemRef={(el) => {
                          itemRefs.current[lesson._id] = el;
                        }}
                      />
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );

  const statusLabel = !enrolled ? 'معاينة مجانية' : isCurrentWatched ? 'مكتمل' : 'قيد التعلّم';
  const statusClass = isCurrentWatched
    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-accent-text';

  return (
    <main className="min-h-screen bg-page-gradient">
      <div className="mx-auto w-full max-w-[1600px] px-3 py-4 md:px-5 md:py-6">
        {/* زر محتوى الدورة على الجوال */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="mb-4 flex w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-4 py-3 text-sm font-bold text-text-primary lg:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <ListTree className="h-4 w-4 text-accent-text" /> محتوى الدورة
          </span>
          {enrolled && <span className="tabular-nums text-accent-text">{percent}%</span>}
        </button>

        {/* درج الجوال */}
        {drawerOpen && (
          <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-label="محتوى الدورة">
            <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
            <aside className="absolute bottom-0 right-0 top-0 flex w-[90%] max-w-sm flex-col bg-[var(--color-bg-secondary)] shadow-2xl">
              {sidebarBody}
            </aside>
          </div>
        )}

        <div
          className={`grid items-start gap-5 ${
            sidebarOpen ? 'lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]' : 'lg:grid-cols-[56px_minmax(0,1fr)]'
          }`}
        >
          {/* الشريط الجانبي — سطح المكتب */}
          {sidebarOpen ? (
            <aside
              aria-label="محتوى الدورة"
              className="sticky top-[calc(88px+var(--promo-h,0px))] hidden max-h-[calc(100dvh-104px-var(--promo-h,0px))] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] shadow-[var(--shadow-sm)] lg:flex"
            >
              {sidebarBody}
            </aside>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              title="إظهار محتوى الدورة"
              aria-label="إظهار محتوى الدورة"
              className="sticky top-[calc(88px+var(--promo-h,0px))] hidden flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-2 py-4 text-text-secondary transition-colors hover:text-accent-text lg:flex"
            >
              <PanelRightOpen className="h-5 w-5" />
              <span className="text-xs font-bold [writing-mode:vertical-rl]">محتوى الدورة</span>
              {enrolled && <b className="text-xs tabular-nums text-accent-text">{percent}%</b>}
            </button>
          )}

          {/* ───────────── المحتوى الرئيسي ───────────── */}
          <div className="min-w-0 space-y-4">
            {/* الرأس: مسار التنقل + الحالة + العنوان + السابق/التالي */}
            <header className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <nav aria-label="مسار التنقل" className="min-w-0">
                  <ol className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
                    <li>
                      <Link href={`/courses/${params.slug}`} className="hover:text-accent-text">
                        {course.title}
                      </Link>
                    </li>
                    <li aria-hidden="true">
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </li>
                    <li className="truncate">{currentLesson.sectionTitle}</li>
                  </ol>
                </nav>
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusClass}`}>{statusLabel}</span>
              </div>

              <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <h1 className="text-xl font-extrabold leading-snug text-text-primary md:text-2xl">{currentLesson.title}</h1>
                  <p className="mt-1 flex items-center gap-3 text-xs text-text-muted tabular-nums">
                    <span>
                      الدرس {currentIndex + 1} من {totalLessons}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Play className="h-3.5 w-3.5" /> {currentLesson.duration}
                    </span>
                  </p>
                </div>

                <nav aria-label="التنقل بين الدروس" className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={!prevLesson}
                    title="الدرس السابق (→)"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] border border-glass-white-15 bg-glass-white-4 px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-glass-white-8 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" /> السابق
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={!nextLesson && !enrolled}
                    title={nextLesson ? 'الدرس التالي (←)' : 'إنهاء الدورة'}
                    className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-accent-solid px-4 text-sm font-bold text-white transition-colors hover:bg-accent-solid-hover disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {nextLesson ? 'التالي' : 'إنهاء الدورة'} <ChevronLeft className="h-4 w-4" />
                  </button>
                </nav>
              </div>
            </header>

            {/* مشغّل الفيديو */}
            <LessonPlayer
              key={currentLesson._id}
              ref={playerRef}
              lesson={currentLesson}
              courseId={course._id}
              courseSlug={params.slug}
              enrolled={!!enrolled}
              startAt={startAt}
              nextLessonTitle={nextLesson?.title}
              completion={completionKind}
              sectionTitle={currentLesson.sectionTitle}
              sectionLessonCount={currentSection?.lessons.length ?? 0}
              nextSectionTitle={nextLesson?.sectionTitle}
              onLessonEnded={handleLessonEnded}
              onContinue={handleNext}
              onActivityCounted={() => getMyLearningStreak().then(setStreak)}
              onPositionSaved={handlePositionSaved}
            />

            {/* زر «أكملت الدرس» تحت الفيديو */}
            {enrolled && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-3 md:p-4">
                {isCurrentWatched ? (
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" /> أكملت هذا الدرس
                  </span>
                ) : (
                  <span className="text-sm text-text-secondary">انتهيت من الدرس؟ علّمه كمكتمل لتتبّع تقدّمك.</span>
                )}
                {!isCurrentWatched && (
                  <button
                    type="button"
                    onClick={handleMarkDone}
                    disabled={markingDone}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-accent-solid px-6 text-sm font-bold text-white transition-colors hover:bg-accent-solid-hover disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                    {markingDone ? 'جارٍ الحفظ...' : 'أكملت الدرس'}
                  </button>
                )}
              </div>
            )}

            {/* غير مسجّل: دعوة للاشتراك */}
            {!enrolled && (
              <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--accent-line)] bg-[var(--accent-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-text-primary">
                  أنت تشاهد درسًا مجانيًا. اشترك في الدورة لفتح كل الدروس وتتبّع تقدّمك والحصول على الشهادة.
                </p>
                <Link
                  href={`/courses/${params.slug}`}
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-accent-solid px-5 text-sm font-bold text-white hover:bg-accent-solid-hover"
                >
                  اشترك الآن
                </Link>
              </div>
            )}

            {/* الدورة مكتملة: بطاقة تهنئة مع تحميل الشهادة */}
            {courseCompleted && (
              <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-emerald-500/30 bg-emerald-500/10 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                    <Award className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-extrabold text-text-primary">مبارك! أتممت الدورة بنجاح 🎉</p>
                    <p className="mt-0.5 text-sm text-text-secondary">شهادة إتمام الدورة جاهزة للتحميل.</p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCertificate}
                    disabled={downloadingCert}
                    className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
                  >
                    {downloadingCert ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    {downloadingCert ? 'جاري التجهيز...' : 'تحميل الشهادة'}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(`/courses/${params.slug}/certificate`)}
                    className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] border border-glass-white-15 px-4 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:bg-glass-white-6"
                  >
                    عرض الشهادة
                  </button>
                </div>
              </div>
            )}

            {/* تبويبات: نبذة · الموارد · ملاحظاتي · أسئلة وأجوبة · اختبار */}
            <div className="overflow-hidden rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)]">
              <LessonTabs tabs={tabs} active={tab} onChange={handleTabChange} idPrefix="lesson" />
              {tabs.map((t) =>
                mountedTabs[t.id] || t.id === tab ? (
                  <div
                    key={`${currentLesson._id}-${t.id}`}
                    role="tabpanel"
                    id={`lesson-panel-${t.id}`}
                    aria-labelledby={`lesson-tab-${t.id}`}
                    hidden={tab !== t.id}
                  >
                    {t.id === 'about' && (
                      <LessonAbout
                        lesson={currentLesson}
                        sectionTitle={currentLesson.sectionTitle}
                        isWatched={isCurrentWatched}
                        canSeek={!!currentLesson.videoUrl && hasAccess}
                        onSeek={seekHere}
                      />
                    )}
                    {t.id === 'resources' && <LessonResources resources={lessonResources} />}
                    {t.id === 'notes' && (
                      <LessonNotes
                        courseId={course._id}
                        lessonId={currentLesson._id}
                        lessons={allLessons}
                        notes={notes}
                        onNotesChange={(fn) => setNotes(fn)}
                        enrolled={!!enrolled}
                        getTime={() => playerRef.current?.getTime() ?? { seconds: 0, supported: false }}
                        onSeekHere={seekHere}
                        onGoToLesson={goToLessonAt}
                      />
                    )}
                    {t.id === 'qna' && (
                      <LessonQnA
                        courseId={course._id}
                        courseSlug={params.slug}
                        lessonId={currentLesson._id}
                        enrolled={!!enrolled}
                        currentUserId={session?.user?.id}
                        isStaff={isAdmin}
                      />
                    )}
                    {t.id === 'quiz' && (
                      <div className="p-2 sm:p-4">
                        <LessonQuiz
                          lessonId={currentLesson._id}
                          courseId={course._id}
                          courseSlug={params.slug}
                          enrolled={!!enrolled}
                        />
                      </div>
                    )}
                  </div>
                ) : null
              )}
            </div>

            <button
              type="button"
              onClick={() => router.push('/dashboard/messages')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-glass-white-15 px-5 py-3 font-semibold text-text-primary transition-colors hover:bg-glass-white-6 hover:text-accent-text"
            >
              <MessageCircle className="h-4 w-4" />
              الدردشة مع المدير
            </button>
          </div>
        </div>
      </div>

      {/* نافذة تقييم سريع للدورة كاملة بعد إنهاء أي درس فيها */}
      {ratingModalLesson && (
        <CourseRatingModal
          isOpen={!!ratingModalLesson}
          onClose={closeRatingModal}
          courseId={course._id}
          courseSlug={params.slug}
          courseTitle={course.title}
          lastLessonId={ratingModalLesson.id}
          lastLessonTitle={ratingModalLesson.title}
          onRated={() => setAlreadyRatedCourse(true)}
        />
      )}
    </main>
  );
}
