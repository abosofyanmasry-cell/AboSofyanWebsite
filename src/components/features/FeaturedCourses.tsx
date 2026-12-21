'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Layers, Sparkles } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { getUserEnrollments } from '@/actions/invitation';
import { getMyResumeMap } from '@/actions/progress';
import { resumeHref } from '@/lib/resume';
import { isVisitorUSD } from '@/lib/visitor-currency-client';
import { CourseCard } from './CourseCard';
import { SortDropdown } from './SortDropdown';
import { SectionHead } from './SectionHead';
import { Reveal } from './Reveal';
import type { SortOption } from './SortDropdown';
import { Skeleton } from '@/components/ui';
import type { Course } from '@/types';

// ─── Constants ────────────────────────────────────────────────

const SORT_OPTIONS: SortOption[] = [
  { value: 'newest', label: 'الأحدث أولاً' },
  { value: 'oldest', label: 'الأقدم أولاً' },
  { value: 'title-asc', label: 'الترتيب أبجدي (أ-ي)' },
  { value: 'title-desc', label: 'الترتيب أبجدي (ي-أ)' },
];

// ─── Sub-components ───────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} variant="card" className="rounded-[var(--radius-lg)]" />
      ))}
    </div>
  );
}

const TYPE_FILTERS = [
  { value: 'all', label: 'الكل', icon: Sparkles },
  { value: 'course', label: 'دورات', icon: BookOpen },
  { value: 'bundle', label: 'باقات', icon: Layers },
] as const;

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="text-center py-12">
      <p className="text-text-secondary mb-4">حدث خطأ أثناء تحميل الدورات</p>
      <button
        onClick={onRetry}
        className="inline-flex items-center justify-center rounded-md font-semibold h-10 px-5 text-sm gap-2 bg-accent-500 text-white hover:bg-accent-600 active:bg-accent-700 transition-all duration-150"
      >
        إعادة المحاولة
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────

export function FeaturedCourses({ initialData }: { initialData?: Course[] }) {
  const [sort, setSort] = useState('newest');
  const [typeFilter, setTypeFilter] = useState<'all' | 'course' | 'bundle'>('all');
  const { data: session } = useSession();

  const {
    data,
    isLoading,
    error,
    refetch,
  } = useQuery<Course[]>({
    queryKey: ['courses', 'featured', sort],
    queryFn: async () => {
      const res = await fetch(`/api/courses?type=all&sort=${sort}`);
      if (!res.ok) throw new Error('فشل تحميل الدورات');
      return res.json();
    },
    // بيانات جاهزة من السيرفر لترتيب "الأحدث" (الافتراضي) فلا يظهر هيكل تحميل
    initialData: sort === 'newest' ? initialData : undefined,
  });

  const { data: enrollments } = useQuery({
    queryKey: ['enrollments', 'mine'],
    queryFn: () => getUserEnrollments(),
    enabled: !!session,
  });
  const enrolledSlugs = new Set((enrollments ?? []).map((e) => e.courseSlug));

  // تقدّم الطالب وموضع توقفه لزر «أكمل المشاهدة» (طلب واحد لكل الدورات)
  const { data: resumeMap } = useQuery({
    queryKey: ['my-resume-map', !!session],
    queryFn: () => getMyResumeMap(),
    enabled: !!session && enrolledSlugs.size > 0,
    staleTime: 30_000,
  });

  // البيانات الجاهزة بالجنيه؛ زائر USD يجلب الأسعار الصحيحة (مع هيكل تحميل بدل عرض عملة خاطئة)
  const [usdPending, setUsdPending] = useState(false);
  useEffect(() => {
    if (!initialData || !isVisitorUSD()) return;
    setUsdPending(true);
    refetch().finally(() => setUsdPending(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(
    () => ({
      all: data?.length ?? 0,
      course: data?.filter((c) => c.type === 'course').length ?? 0,
      bundle: data?.filter((c) => c.type === 'bundle').length ?? 0,
    }),
    [data]
  );
  const visible = useMemo(
    () => (data ?? []).filter((c) => typeFilter === 'all' || c.type === typeFilter),
    [data, typeFilter]
  );

  // ── Loading State ──
  if (isLoading || usdPending) {
    return (
      <section id="courses" className="section">
        <div className="container">
          <div className="flex justify-between items-center mb-8">
            <Skeleton variant="text" className="h-8 w-48" />
            <Skeleton variant="rectangular" className="h-10 w-40 rounded-[var(--radius-md)]" />
          </div>
          <SkeletonGrid />
        </div>
      </section>
    );
  }

  // ── Error State ──
  if (error) {
    return (
      <section id="courses" className="section">
        <div className="container">
          <ErrorState onRetry={() => refetch()} />
        </div>
      </section>
    );
  }

  // ── Empty State — hide the entire section ──
  if (!data || data.length === 0) return null;

  // ── Data State ──
  return (
    <section id="courses" className="section section-alt relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-dots opacity-50"
        style={{
          maskImage: 'linear-gradient(to bottom, black, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, black, transparent)',
        }}
      />
      <div className="animate-blob pointer-events-none absolute -right-40 top-20 h-96 w-96 rounded-full bg-accent-500/10 blur-[110px]" />
      <div className="animate-blob-slow pointer-events-none absolute -left-40 bottom-10 h-96 w-96 rounded-full bg-navy-500/10 blur-[110px]" />

      <div className="container relative">
        <SectionHead
          kicker="ابدأ رحلتك"
          title="الدورات المميزة"
          description="دورات عملية مختارة بعناية لتبني براندك خطوة بخطوة"
        />

        {/* شريط التصفية والترتيب */}
        <Reveal className="mb-8">
          <div className="flex flex-col items-stretch justify-between gap-4 rounded-[28px] border-[3px] border-[var(--mj-line,var(--glass-white-10))] bg-[var(--color-bg-secondary)] p-3 shadow-[0_6px_0_var(--mj-line,transparent)] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="تصفية الدورات">
              {TYPE_FILTERS.map(({ value, label, icon: Icon }) => {
                const active = typeFilter === value;
                if (value !== 'all' && counts[value] === 0) return null;
                return (
                  <button
                    key={value}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTypeFilter(value)}
                    className={`relative inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors duration-300 ${
                      active ? 'text-[var(--mj-ink,#fff)]' : 'text-text-secondary hover:text-accent-600'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="course-filter-pill"
                        className="absolute inset-0 rounded-full border-2 border-[var(--mj-line,transparent)] bg-[var(--mj-yellow,var(--color-orange-500))] shadow-[0_3px_0_var(--mj-line,transparent)]"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <span className="relative flex items-center gap-2">
                      <Icon className="h-4 w-4" />
                      {label}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] leading-none ${
                          active ? 'bg-black/10' : 'bg-accent-500/10 text-accent-600'
                        }`}
                      >
                        {counts[value].toLocaleString('ar-EG')}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <SortDropdown options={SORT_OPTIONS} value={sort} onChange={setSort} />
          </div>
        </Reveal>

        <div key={`${typeFilter}-${sort}`} className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-7 lg:grid-cols-3">
          {visible.map((course, index) => (
            <Reveal key={course._id} delay={(index % 3) * 0.08} className="h-full">
              <CourseCard
                course={course}
                isEnrolled={enrolledSlugs.has(course.slug)}
                resume={resumeMap?.[course.slug] ? { href: resumeHref(course.slug, resumeMap[course.slug]), percent: resumeMap[course.slug].percent, started: resumeMap[course.slug].started, done: resumeMap[course.slug].done, lessonNumber: resumeMap[course.slug].lessonNumber, lessonTitle: resumeMap[course.slug].lessonTitle } : undefined}
              />
            </Reveal>
          ))}
        </div>

        {/* عرض الكل */}
        <Reveal className="mt-12 text-center">
          <Link href="/courses" className="group inline-block">
            <button
              type="button"
              className="inline-flex items-center gap-3 rounded-full border-[3px] border-[var(--mj-line,var(--color-orange-500))] bg-[var(--mj-yellow,transparent)] px-9 py-3.5 text-base font-extrabold text-[var(--mj-ink,var(--color-orange-600))] shadow-[0_6px_0_var(--mj-line,transparent)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_9px_0_var(--mj-line,transparent)] active:translate-y-1 active:shadow-[0_2px_0_var(--mj-line,transparent)]"
            >
              عرض كل الدورات
              <ArrowLeft className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-2" />
            </button>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
