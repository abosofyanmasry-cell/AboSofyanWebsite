'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { usePromo } from '@/components/layout/PromoProvider';
import { RedeemCodeForm } from '@/components/features';
import { BuyNowButton } from './BuyNowButton';
import { PriceDisplay, RatingStars, ImageWithFallback } from '@/components/ui';
import { checkEnrollment } from '@/actions/invitation';
import { getMyProgress } from '@/actions/progress';
import {
  BookOpen,
  ArrowLeftToLine,
  Users,
  Link2,
  Check,
  GraduationCap,
  Layers,
  PlayCircle,
  Clock,
  Award,
  ShieldCheck,
  Play,
  Trophy,
} from 'lucide-react';
import type { Course } from '@/types';

export interface CourseDetailClientProps {
  course: Course;
}

const badgeLabels: Record<string, string> = {
  new: 'جديد',
  popular: 'الأكثر طلباً',
  trending: 'رائج',
  sale: 'خصم',
};

export function CourseDetailClient({ course: rawCourse }: CourseDetailClientProps) {
  const { data: session } = useSession();
  const promo = usePromo();
  // السعر المعروض بعد الخصم الموسمي؛ زر الشراء يستلم السعر الأصلي (rawCourse) ويُطبَّق الخصم عند العرض والدفع
  const course = useMemo(() => promo.applyToPrice(rawCourse._id, rawCourse), [promo, rawCourse]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);
  const [lastLessonId, setLastLessonId] = useState<string | undefined>();
  const [lastWatchedAt, setLastWatchedAt] = useState<string | undefined>();

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/courses/${course.slug}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('[CourseDetailClient] copy link error:', err);
    }
  };

  useEffect(() => {
    if (!course.slug || !session) {
      setLoading(false);
      return;
    }
    checkEnrollment(course.slug).then(async (enrolled) => {
      setIsEnrolled(enrolled);
      if (enrolled) {
        const progress = await getMyProgress(course._id).catch(() => null);
        if (progress) {
          setWatchedIds(progress.watchedLessonIds);
          setLastLessonId(progress.lastLessonId);
          setLastWatchedAt(progress.lastWatchedAt);
        }
      }
      setLoading(false);
    });
  }, [course.slug, course._id, session]);

  const scrollToPreview = () => {
    const target = document.getElementById('course-trailer') || document.getElementById('course-curriculum');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading) {
    return (
      <div className="cp-hero animate-pulse">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_380px] gap-8">
          <div className="space-y-4">
            <div className="h-6 w-24 rounded-full bg-glass-white-8" />
            <div className="h-10 w-3/4 rounded-md bg-glass-white-8" />
            <div className="h-24 w-full rounded-md bg-glass-white-8" />
          </div>
          <div className="h-80 rounded-[var(--radius-lg)] bg-glass-white-8" />
        </div>
      </div>
    );
  }

  const sectionsCount = course.curriculum?.length ?? 0;
  const lessonsCount = course.curriculum?.reduce((sum, s) => sum + s.lessons.length, 0) ?? 0;
  const badgeLabel = course.badge ? badgeLabels[course.badge] : null;
  const isBundle = course.type === 'bundle';
  const lead = course.description?.split(/\n+/).map((p) => p.trim()).find(Boolean) ?? '';

  const stats = [
    { icon: Layers, value: sectionsCount, label: 'أقسام' },
    { icon: PlayCircle, value: lessonsCount, label: 'درسًا' },
    ...(course.duration ? [{ icon: Clock, value: course.duration, label: 'المدة' }] : []),
    { icon: Award, value: 'شهادة', label: 'إتمام' },
  ];

  const instructor = course.instructor;

  // استكمال من حيث توقّف الطالب: أول درس لم يُشاهد بعد (أو الدرس التالي لآخر درس شاهده)
  const allLessons = (course.curriculum ?? []).flatMap((s) => s.lessons);
  const watchedCount = allLessons.filter((l) => watchedIds.includes(l._id)).length;
  const percent = lessonsCount > 0 ? Math.round((watchedCount / lessonsCount) * 100) : 0;
  const resumeLesson = (() => {
    const lastIdx = lastLessonId ? allLessons.findIndex((l) => l._id === lastLessonId) : -1;
    const afterLast = lastIdx >= 0 ? allLessons[lastIdx + 1] : undefined;
    return allLessons.find((l) => !watchedIds.includes(l._id)) ?? afterLast ?? allLessons[0];
  })();
  const resumeHref = resumeLesson
    ? `/courses/${course.slug}/watch?lesson=${resumeLesson._id}`
    : `/courses/${course.slug}/watch`;
  const resumeLabel = watchedCount === 0 ? 'ابدأ التعلم' : percent >= 100 ? 'راجع الدورة' : 'أكمل من حيث توقفت';
  const completed = percent >= 100;
  const statusText = completed ? 'أتممت الدورة' : watchedCount === 0 ? 'لم تبدأ بعد' : 'في تقدّم';
  const firstPreview = allLessons.find((l) => l.isPreview);
  const lastActivity = lastWatchedAt
    ? new Date(lastWatchedAt).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <>
    <section className="cp-hero animate-drift-up">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-10 items-start">
        {/* ── Text side ── */}
        <div className="flex flex-col gap-5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="kicker">
              <GraduationCap size={16} />
              {isBundle ? 'باقة دورات' : 'دورة'}
            </span>
            {badgeLabel && (
              <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-br from-accent-500 to-accent-600">
                {badgeLabel}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-text-primary leading-[1.3] tracking-tight break-words">
            {course.title}
          </h1>

          <RatingStars rating={course.rating} reviewCount={course.reviewCount ?? 0} size="sm" />

          {lead && (
            <p className="text-base md:text-lg text-text-secondary leading-relaxed line-clamp-4">{lead}</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {course.categories?.map((cat, i) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs font-semibold text-text-secondary bg-glass-white-6 border border-glass-white-10">
                {cat}
              </span>
            ))}
            {course.studentCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-text-secondary bg-glass-white-6 border border-glass-white-10">
                <Users size={13} /> {course.studentCount} طالب
              </span>
            )}
          </div>

          {instructor && (
            <div className="flex items-center gap-3 pt-2">
              <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 ring-2 ring-[var(--accent-line)]">
                <ImageWithFallback src={instructor.avatar} alt={instructor.name} fill className="object-cover" sizes="48px" />
              </div>
              <div>
                <p className="text-xs text-text-muted">المحاضر</p>
                <p className="font-bold text-text-primary">{instructor.name}</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Side card ── */}
        <aside className="surface-card !rounded-[var(--radius-lg)] overflow-hidden lg:sticky lg:top-24 hover:!translate-y-0">
          {(() => {
            const thumbInner = (
              <>
                <ImageWithFallback
                  src={course.thumbnail}
                  alt={course.title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 380px"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                <span className="cp-play">
                  <PlayCircle size={34} />
                </span>
              </>
            );
            return isEnrolled ? (
              <Link
                href={resumeHref}
                aria-label={resumeLabel}
                className="cp-thumb group relative block w-full aspect-video overflow-hidden"
              >
                {thumbInner}
              </Link>
            ) : (
              <button
                type="button"
                onClick={scrollToPreview}
                aria-label="مشاهدة المعاينة"
                className="cp-thumb group relative block w-full aspect-video overflow-hidden"
              >
                {thumbInner}
              </button>
            );
          })()}

          <div className="p-5 space-y-4">
            {isEnrolled ? (
              <>
                <p
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-bold ${
                    completed
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--accent-line)] bg-[var(--accent-soft)] text-accent-text'
                  }`}
                >
                  {completed ? <Trophy size={16} /> : <BookOpen size={16} />} {statusText}
                </p>
                <a
                  href={resumeHref}
                  className="btn-shine flex items-center justify-center gap-2 h-12 rounded-[var(--radius-md)] font-bold text-white bg-gradient-to-br from-accent-600 to-accent-700 hover:shadow-[var(--shadow-accent)] transition-all"
                >
                  <ArrowLeftToLine size={18} /> {resumeLabel}
                </a>
                {resumeLesson && watchedCount > 0 && percent < 100 && (
                  <p className="text-xs text-text-secondary text-center -mt-2 truncate">التالي: {resumeLesson.title}</p>
                )}
                <a
                  href={`/dashboard/groups/${course._id}`}
                  className="flex items-center justify-center gap-2 h-11 rounded-[var(--radius-md)] font-semibold text-text-primary border border-glass-white-15 hover:bg-glass-white-6 transition-colors"
                >
                  <Users size={16} /> جروب الدورة
                </a>
              </>
            ) : (
              <>
                <PriceDisplay
                  price={course.price}
                  originalPrice={course.originalPrice}
                  currency={course.currency}
                  size="lg"
                />
                <BuyNowButton course={rawCourse} size="lg" className="w-full" />
                {firstPreview && (
                  <Link
                    href={`/courses/${course.slug}/watch?lesson=${firstPreview._id}`}
                    className="flex items-center justify-center gap-2 h-11 rounded-[var(--radius-md)] font-semibold text-accent-text border border-[var(--accent-line)] bg-[var(--accent-soft)] hover:bg-[var(--accent-soft-2)] transition-colors"
                  >
                    <Play size={16} /> شاهد درسًا مجانيًا
                  </Link>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full flex items-center justify-center gap-2 h-10 rounded-[var(--radius-md)] text-sm font-semibold text-text-secondary hover:text-accent-text hover:bg-[var(--accent-soft)] transition-colors"
              title="نسخ رابط الدورة لدعوة صديق"
            >
              {copied ? <Check size={16} /> : <Link2 size={16} />}
              {copied ? 'تم النسخ' : 'ادعُ صديقًا'}
            </button>

            <ul className="grid grid-cols-2 gap-2 pt-1">
              {stats.map((s) => (
                <li
                  key={s.label}
                  className="flex items-center gap-2.5 rounded-[var(--radius-md)] p-3 bg-[var(--color-bg-default)] border border-glass-white-8"
                >
                  <span className="icon-tile w-9 h-9 shrink-0">
                    <s.icon size={17} />
                  </span>
                  <span className="leading-tight">
                    <b className="block text-sm text-text-primary">{s.value}</b>
                    <span className="text-xs text-text-muted">{s.label}</span>
                  </span>
                </li>
              ))}
            </ul>

            {!isEnrolled && (
              <div className="flex items-center gap-2 justify-center text-xs text-text-muted">
                <ShieldCheck size={15} className="text-success" />
                دفع آمن ومضمون
              </div>
            )}
          </div>

          {!isEnrolled && (
            <div className="border-t border-glass-white-8 p-5 pt-4">
              <RedeemCodeForm />
            </div>
          )}
        </aside>
      </div>
    </section>

    {/* بعد الاشتراك: شريط التقدّم */}
    {isEnrolled && (
      <section className="panel mt-6 !p-5 md:!p-6" aria-label="تقدّمك في الدورة">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <b className="text-lg font-extrabold text-text-primary tabular-nums">{percent}% مكتمل</b>
          <small className="text-xs text-text-muted">
            {lastActivity ? `آخر نشاط في ${lastActivity} · ` : ''}
            <span className="tabular-nums">{watchedCount}/{lessonsCount} درس</span>
          </small>
        </div>
        <div
          className="h-3 w-full rounded-full bg-glass-white-10 overflow-hidden"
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
      </section>
    )}

    {/* شريط شراء ثابت على الجوال */}
    <div className="cp-mobile-bar lg:hidden">
      {isEnrolled ? (
        <a
          href={resumeHref}
          className="btn-shine flex flex-1 items-center justify-center gap-2 h-12 rounded-[var(--radius-md)] font-bold text-white bg-gradient-to-br from-accent-600 to-accent-700"
        >
          <ArrowLeftToLine size={18} /> {resumeLabel}{watchedCount > 0 && percent < 100 ? ` (${percent}%)` : ''}
        </a>
      ) : (
        <>
          <PriceDisplay price={course.price} originalPrice={course.originalPrice} currency={course.currency} size="md" />
          <BuyNowButton course={rawCourse} size="md" className="flex-1" />
        </>
      )}
    </div>
    </>
  );
}
