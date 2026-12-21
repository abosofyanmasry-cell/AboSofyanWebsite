import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Image from 'next/image';
import { getCourseBySlug } from '@/lib/mock-data';
import { formatPrice } from '@/lib/utils';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/ui';
import { CourseDetailClient } from '@/components/features/CourseDetailClient';
import { BundleBadge } from '@/components/features';
import { Clock, BookOpen, TrendingDown, Award } from 'lucide-react';
import type { Course } from '@/types';
import { DEFAULT_OG_IMAGES } from '@/lib/constants';

// ─── Metadata ─────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const course = await getCourseBySlug(params.slug);
  if (!course) {
    return { title: 'الحزمة غير موجودة' };
  }

  const title = `${course.title} | أبو سفيان`;
  const description = course.description?.slice(0, 160) || '';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: course.thumbnail ? [{ url: course.thumbnail }] : DEFAULT_OG_IMAGES,
    },
  };
}

// ─── Countdown Timer Placeholder ──────────────────────────────

function BundleCountdown() {
  // In a real app, this would read `countdownEnd` from the bundle data.
  // For now, show a static "limited time offer" message.
  return (
    <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-md)] p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-warning-bg flex items-center justify-center shrink-0">
        <Clock className="w-5 h-5 text-warning" />
      </div>
      <div>
        <p className="text-sm font-semibold text-text-primary">عرض لفترة محدودة</p>
        <p className="text-xs text-text-muted">أسعار خاصة للحزم المتكاملة</p>
      </div>
    </div>
  );
}

// ─── Included Courses List ────────────────────────────────────

function IncludedCoursesList({ course }: { course: Course }) {
  // Bundles store their included courses in curriculum[0].lessons
  const includedLessons = course.curriculum[0]?.lessons || [];

  if (includedLessons.length === 0) return null;

  return (
    <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6 md:p-8">
      <h2 className="text-xl font-bold text-text-primary mb-6 flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-accent" />
        الدورات المضمنة في هذه الحزمة
      </h2>

      <div className="space-y-4">
        {includedLessons.map((lesson, i) => {
          const isLast = i === includedLessons.length - 1;
          const averagePrice = course.originalPrice
            ? Math.round(course.originalPrice / includedLessons.length)
            : null;

          return (
            <div
              key={lesson._id}
              className="flex items-center gap-4 p-4 bg-[var(--color-bg-secondary)] border border-glass-white-6 rounded-[var(--radius-md)] hover:bg-glass-white-8 transition-colors duration-150"
            >
              {/* Course number */}
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-accent">{i + 1}</span>
              </div>

              {/* Course info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-primary">{lesson.title}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-text-muted flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {lesson.duration}
                  </span>
                  {lesson.isPreview && (
                    <span className="text-xs text-success">معاينة مجانية</span>
                  )}
                  {averagePrice && (
                    <span className="text-xs text-text-muted">
                      ~{formatPrice(averagePrice, course.currency)} بشكل منفرد
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Savings Summary */}
      {course.originalPrice && course.originalPrice > course.price && (
        <div className="mt-6 p-4 bg-success-bg border border-success/20 rounded-[var(--radius-md)] flex items-center gap-3">
          <TrendingDown className="w-6 h-6 text-success shrink-0" />
          <div>
            <p className="text-sm font-semibold text-success">توفير كبير!</p>
            <p className="text-xs text-text-muted">
              القيمة الإجمالية للدورات:{' '}
              <span className="line-through">{formatPrice(course.originalPrice, course.currency)}</span>
              {' '}— سعر الحزمة: <span className="text-success font-bold">{formatPrice(course.price, course.currency)}</span>
              {' '}(توفير {Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100)}%)
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Bundle Value Props ───────────────────────────────────────

function BundleValueProps() {
  const items = [
    { icon: TrendingDown, label: 'وفر أكثر من 80%', desc: 'عند شراء الحزمة بدلاً من الدورات المنفردة' },
    { icon: Award, label: 'محتوى متكامل', desc: 'دورات مترابطة تغطي الموضوع من جميع الجوانب' },
    { icon: Clock, label: 'وصول مدى الحياة', desc: 'اشترك مرة واحدة وارجع للمحتوى في أي وقت' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10">
      {items.map((item, i) => {
        const Icon = item.icon;
        return (
          <div
            key={i}
            className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-md)] p-4 text-center"
          >
            <Icon className="w-6 h-6 text-accent mx-auto mb-2" />
            <p className="text-sm font-semibold text-text-primary">{item.label}</p>
            <p className="text-xs text-text-muted mt-1">{item.desc}</p>
          </div>
        );
      })}
    </div>
  );
}

// ─── Page Component ───────────────────────────────────────────

export default async function BundleDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const course = await getCourseBySlug(params.slug);

  if (!course || course.type !== 'bundle') {
    notFound();
  }

  const includedLessons = course.curriculum[0]?.lessons || [];
  const savingsPercent = course.originalPrice
    ? Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100)
    : 0;

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'الرئيسية', href: '/' },
    { label: 'الدورات', href: '/courses' },
    { label: course.title },
  ];

  return (
    <main className="section py-8">
      <div className="container">
        {/* Breadcrumbs */}
        <Breadcrumbs items={breadcrumbItems} className="mb-6" />

        {/* Bundle Badge */}
        <div className="mb-6">
          <BundleBadge
            courseCount={includedLessons.length}
            savingsPercent={savingsPercent}
          />
        </div>

        {/* Countdown / Limited Offer */}
        <div className="mb-6">
          <BundleCountdown />
        </div>

        {/* Course detail with direct Buy Now / Register button */}
        <CourseDetailClient course={course} />

        {/* Included Courses */}
        <div className="mt-10">
          <IncludedCoursesList course={course} />
        </div>

        {/* Bundle Value Props */}
        <BundleValueProps />
      </div>
    </main>
  );
}
