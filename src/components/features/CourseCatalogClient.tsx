'use client';

import { useState, useMemo, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { usePromo } from '@/components/layout/PromoProvider';
import { useSession } from 'next-auth/react';
import { getUserEnrollments } from '@/actions/invitation';
import { getMyResumeMap } from '@/actions/progress';
import { resumeHref } from '@/lib/resume';
import { isVisitorUSD } from '@/lib/visitor-currency-client';
import { CatalogCourseCard } from './CatalogCourseCard';
import { CatalogDropdown } from './CatalogDropdown';
import type { CatalogDropdownOption } from './CatalogDropdown';
import { Button, Skeleton } from '@/components/ui';
import { ArrowDownUp, BookOpen, GraduationCap, LayoutGrid, Search, X } from 'lucide-react';
import './catalog.css';
import type { Course, Category } from '@/types';

// ─── Constants ────────────────────────────────────────────────

const SORT_OPTIONS: CatalogDropdownOption[] = [
  { value: 'newest', label: 'الأحدث أولاً' },
  { value: 'oldest', label: 'الأقدم أولاً' },
  { value: 'title-asc', label: 'الترتيب أبجدي (أ-ي)' },
  { value: 'title-desc', label: 'الترتيب أبجدي (ي-أ)' },
];

// ─── Props ─────────────────────────────────────────────────────

export interface CourseCatalogClientProps {
  initialCategorySlug?: string;
  initialCategoryName?: string;
  /** بيانات جاهزة من السيرفر (اختيارية) لتفادي هيكل التحميل عند أول عرض */
  initialCourses?: Course[];
  initialCategories?: Category[];
}

// ─── Sub-components ───────────────────────────────────────────

function CatalogSkeletonGrid() {
  return (
    <div className="cc-grid">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} variant="card" className="rounded-[var(--radius-lg)]" />
      ))}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="text-center py-16">
      <p className="text-text-secondary mb-4">حدث خطأ أثناء تحميل الدورات</p>
      <Button variant="primary" size="md" onClick={onRetry}>
        إعادة المحاولة
      </Button>
    </div>
  );
}

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="cat-empty">
      <span className="cat-empty-ic">
        <BookOpen className="h-7 w-7" />
      </span>
      <h3>لا توجد دورات تطابق بحثك</h3>
      <p>جرّب كلمة بحث مختلفة أو اختر محاضرًا أو تصنيفًا آخر.</p>
      <Button variant="secondary" size="md" onClick={onClear}>
        مسح البحث والفلاتر
      </Button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────

export function CourseCatalogClient({
  initialCategorySlug,
  initialCategoryName,
  initialCourses,
  initialCategories,
}: CourseCatalogClientProps) {
  const { data: session } = useSession();

  // وضع «الدورات المخفّضة»: يأتي من الضغط على شريط الخصومات (?promo=1)
  const promo = usePromo();
  const promoOnly = useSearchParams().get('promo') === '1';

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

  // ── Filter State ──
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>(initialCategorySlug ?? 'all');
  const [instructor, setInstructor] = useState<string>('all');
  const [sort, setSort] = useState('newest');
  const selectedCategories = useMemo(() => (category === 'all' ? [] : [category]), [category]);

  // ── Fetch Categories (for sidebar) ──
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await fetch('/api/categories');
      if (!res.ok) throw new Error('فشل تحميل التصنيفات');
      return res.json();
    },
    staleTime: 300000, // 5 min cache
    initialData: initialCategories,
  });

  // ── Compute category counts from all courses ──
  const { data: allCourses } = useQuery<Course[]>({
    queryKey: ['courses', 'all-for-counts'],
    queryFn: async () => {
      const res = await fetch('/api/courses?type=all');
      if (!res.ok) throw new Error('فشل تحميل الدورات');
      return res.json();
    },
    staleTime: 60000,
    initialData: initialCourses,
  });

  const categoryCounts = useMemo(() => {
    if (!allCourses) return {};
    const counts: Record<string, number> = {};
    allCourses.forEach((course) => {
      course.categories.forEach((cat) => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    return counts;
  }, [allCourses]);

  const categoriesWithCounts = useMemo(() => {
    if (!categories) return [];
    return categories
      .map((cat) => ({
        slug: cat.slug,
        name: cat.name,
        count: categoryCounts[cat.slug] || 0,
      }))
      .filter((cat) => cat.count > 0);
  }, [categories, categoryCounts]);

  // ── Build query params for API call ──
  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    params.set('sort', sort);

    params.set('type', 'all');

    // Category filter
    if (selectedCategories.length > 0) {
      params.set('categories', selectedCategories.join(','));
    }

    return params.toString();
  }, [sort, selectedCategories]);

  // ── Fetch Courses ──
  const {
    data: courses,
    isLoading,
    error,
    refetch,
  } = useQuery<Course[]>({
    queryKey: ['courses', 'catalog', queryParams],
    queryFn: async () => {
      const res = await fetch(`/api/courses?${queryParams}`);
      if (!res.ok) throw new Error('فشل تحميل الدورات');
      return res.json();
    },
    // البيانات الجاهزة تخص العرض الافتراضي فقط (الأحدث، كل الأنواع، بلا تصنيف)
    initialData: queryParams === 'sort=newest&type=all' ? initialCourses : undefined,
  });

  // في وضع الخصم نعرض الدورات المشمولة بالخصم فقط
  const visibleCourses = useMemo(
    () => (promoOnly && courses ? courses.filter((c) => promo.appliesTo(c._id)) : courses),
    [promoOnly, courses, promo]
  );

  // خيارات المحاضرين (من كل الدورات حتى لا تختفي الخيارات عند التصفية)
  const instructorOptions = useMemo<CatalogDropdownOption[]>(() => {
    const counts = new Map<string, number>();
    (allCourses ?? courses ?? []).forEach((c) => {
      const n = c.instructor?.name?.trim();
      if (n) counts.set(n, (counts.get(n) ?? 0) + 1);
    });
    return [
      { value: 'all', label: 'كل المحاضرين' },
      ...Array.from(counts.entries())
        .sort((a, b) => a[0].localeCompare(b[0], 'ar'))
        .map(([name, count]) => ({ value: name, label: name, count })),
    ];
  }, [allCourses, courses]);

  const categoryOptions = useMemo<CatalogDropdownOption[]>(
    () => [
      { value: 'all', label: 'كل التصنيفات' },
      ...categoriesWithCounts.map((c) => ({ value: c.slug, label: c.name, count: c.count })),
    ],
    [categoriesWithCounts]
  );

  // البحث بالاسم أو المحاضر + فلتر المحاضر (على الجهاز، فوري)
  const shownCourses = useMemo(() => {
    if (!visibleCourses) return visibleCourses;
    const q = search.trim().toLowerCase();
    return visibleCourses.filter(
      (c) =>
        (instructor === 'all' || c.instructor?.name === instructor) &&
        (!q || c.title.toLowerCase().includes(q) || (c.instructor?.name ?? '').toLowerCase().includes(q))
    );
  }, [search, instructor, visibleCourses]);

  // البيانات الجاهزة بالجنيه؛ زائر USD يجلب الأسعار الصحيحة (مع هيكل تحميل بدل عملة خاطئة)
  const [usdPending, setUsdPending] = useState(false);
  useEffect(() => {
    if (!initialCourses || !isVisitorUSD()) return;
    setUsdPending(true);
    refetch().finally(() => setUsdPending(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const showLoading = isLoading || usdPending;

  // ── Handlers ──
  const handleClearFilters = () => {
    setSearch('');
    setInstructor('all');
    setCategory(initialCategorySlug ?? 'all');
  };

  return (
    <div>
      {/* ── شريط البحث والفلاتر ── */}
      <div className="cat-filters" role="search">
        <label className="cat-search">
          <span className="sr-only">ابحث عن دورة</span>
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الدورة أو المحاضر…"
            className="cat-input"
          />
          {search && (
            <button type="button" className="cat-clear" onClick={() => setSearch('')} aria-label="مسح البحث">
              <X aria-hidden="true" />
            </button>
          )}
        </label>

        <CatalogDropdown
          name="المحاضر"
          icon={<GraduationCap size={17} />}
          options={instructorOptions}
          value={instructor}
          onChange={setInstructor}
          searchPlaceholder="ابحث عن محاضر..."
        />

        {!initialCategorySlug && categoryOptions.length > 1 && (
          <CatalogDropdown
            name="التصنيف"
            icon={<LayoutGrid size={17} />}
            options={categoryOptions}
            value={category}
            onChange={setCategory}
            searchPlaceholder="ابحث عن تصنيف..."
          />
        )}

        <CatalogDropdown
          name="الترتيب"
          icon={<ArrowDownUp size={17} />}
          options={SORT_OPTIONS}
          value={sort}
          onChange={setSort}
          neutralValue="newest"
          searchable={false}
          separator={false}
        />
      </div>

      {/* ── العنوان وعدد النتائج ── */}
      <div className="cat-results">
        {promoOnly ? (
          <>
            <h2>دورات عليها خصم{promo.name ? ` — ${promo.name}` : ''}</h2>
            <Link href="/courses" className="text-sm font-semibold text-accent-500 hover:underline">
              عرض كل الدورات
            </Link>
          </>
        ) : initialCategoryName ? (
          <h2>دورات {initialCategoryName}</h2>
        ) : (
          <h2>جميع الدورات والحزم</h2>
        )}
        {!showLoading && shownCourses && shownCourses.length > 0 && (
          <span className="cat-count" aria-live="polite">
            {shownCourses.length.toLocaleString('ar-EG')} {shownCourses.length === 1 ? 'دورة' : 'دورات'}
          </span>
        )}
      </div>

      {showLoading && <CatalogSkeletonGrid />}

      {error && !showLoading && <ErrorState onRetry={() => refetch()} />}

      {!showLoading && !error && shownCourses && shownCourses.length === 0 && <EmptyState onClear={handleClearFilters} />}

      {!showLoading && !error && shownCourses && shownCourses.length > 0 && (
        <div className="cc-grid">
          {shownCourses.map((course) => (
            <CatalogCourseCard
              key={course._id}
              course={course}
              isEnrolled={enrolledSlugs.has(course.slug)}
              resume={
                resumeMap?.[course.slug]
                  ? {
                      href: resumeHref(course.slug, resumeMap[course.slug]),
                      percent: resumeMap[course.slug].percent,
                      started: resumeMap[course.slug].started,
                      done: resumeMap[course.slug].done,
                      lessonNumber: resumeMap[course.slug].lessonNumber,
                      lessonTitle: resumeMap[course.slug].lessonTitle,
                    }
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
