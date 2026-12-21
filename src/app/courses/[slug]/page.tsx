import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCourseBySlug, getReviewsByCourse } from '@/lib/mock-data';
import { getApprovedReviewsForCourse } from '@/actions/reviews';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/ui';
import {
  CurriculumAccordion,
  InstructorCard,
  ReviewsSection,
  ReviewSubmitForm,
  BundleBadge,
  PromoVideoPlayer,
  CourseSectionNav,
} from '@/components/features';
import { CourseDetailClient } from '@/components/features/CourseDetailClient';
import { CourseCertificateCard } from '@/components/features/CourseCertificateCard';
import { ShieldCheck, Users, Clock, GraduationCap, CheckCircle2, MessageCircle, ListChecks, Lock } from 'lucide-react';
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
    return { title: 'الدورة غير موجودة' };
  }

  const title = `${course.title} | أبو سفيان`;
  const description = course.description?.slice(0, 160) || '';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      images: course.thumbnail ? [{ url: course.thumbnail }] : DEFAULT_OG_IMAGES,
    },
  };
}

// ─── JSON-LD Structured Data ──────────────────────────────────

function CourseJsonLd({ course }: { course: Course }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.description,
    provider: {
      '@type': 'Person',
      name: course.instructor.name,
    },
    offers: {
      '@type': 'Offer',
      price: course.price,
      priceCurrency: course.currency || 'EGP',
      availability: 'https://schema.org/InStock',
    },
    ...(course.duration ? { timeRequired: course.duration } : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

// ─── About Course Section ─────────────────────────────────────

function AboutCourseSection({ course }: { course: Course }) {
  const paragraphs = course.description.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const learnings = course.learnings ?? [];
  const audience = course.targetAudience ?? [];
  const prereq = course.prerequisites ?? [];

  const List = ({ items }: { items: string[] }) => (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 text-text-secondary leading-relaxed">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft-2)] text-accent-600">
            <CheckCircle2 className="h-4 w-4" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-6">
      <section className="panel">
        <h2 className="text-2xl font-extrabold text-text-primary mb-5">عن هذه الدورة</h2>
        <div className="space-y-4">
          {paragraphs.map((paragraph, i) => (
            <p key={i} className="text-text-secondary leading-loose">
              {paragraph}
            </p>
          ))}
        </div>
      </section>

      {learnings.length > 0 && (
        <section className="panel">
          <h3 className="text-xl font-extrabold text-text-primary mb-5 flex items-center gap-3">
            <span className="icon-tile h-10 w-10"><GraduationCap className="w-5 h-5" /></span>
            ماذا ستتعلم؟
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {learnings.map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 rounded-[var(--radius-md)] border border-glass-white-8 bg-[var(--color-bg-default)] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent-line)] hover:shadow-md"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
                <span className="text-sm leading-relaxed text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {(audience.length > 0 || prereq.length > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {audience.length > 0 && (
            <section className="panel">
              <h3 className="text-lg font-extrabold text-text-primary mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-accent-600" />
                هذه الدورة مناسبة لـ
              </h3>
              <List items={audience} />
            </section>
          )}
          {prereq.length > 0 && (
            <section className="panel">
              <h3 className="text-lg font-extrabold text-text-primary mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-accent-600" />
                المتطلبات المسبقة
              </h3>
              <List items={prereq} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Page Component ───────────────────────────────────────────

export default async function CourseDetailPage({ params }: { params: { slug: string } }) {
  const course = await getCourseBySlug(params.slug);

  if (!course) {
    notFound();
  }

  // Fetch reviews (static seed reviews + real student-submitted reviews from the database)
  const staticReviews = await getReviewsByCourse(course._id);
  const dbReviews = await getApprovedReviewsForCourse(course._id);
  const reviews = [...dbReviews, ...staticReviews];

  // Compute average rating from reviews
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : course.rating || 0;

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: 'الرئيسية', href: '/' },
    { label: 'الدورات', href: '/courses' },
    { label: course.title },
  ];

  const isBundle = course.type === 'bundle';
  const savingsPercent = course.originalPrice
    ? Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100)
    : 0;

  return (
    <main className="section py-8">
      <CourseJsonLd course={course} />

      {/* Promo Trailer - the very first thing on the page, so it starts playing
          right in front of the visitor before they've scrolled at all. Sits outside
          the container/breadcrumbs on purpose so nothing renders above it. Uses the
          same delayed-src trick as the lesson player: starts on "about:blank" and
          swaps in the real autoplay+unmuted src on the visitor's first interaction,
          since browsers block unmuted autoplay before that. */}
      {course.promoVideoUrl && (
        <div className="container">
          <section id="course-trailer" className="mb-8 scroll-mt-24">
            <PromoVideoPlayer videoUrl={course.promoVideoUrl} title={`فيديو دعائي - ${course.title}`} />
          </section>
        </div>
      )}

      <div className="container min-w-0">
        {/* Breadcrumbs */}
        <Breadcrumbs items={breadcrumbItems} className="mb-5" />

        {/* Bundle Badge (for bundles) */}
        {isBundle && course.curriculum[0]?.lessons && (
          <div className="mb-6">
            <BundleBadge
              courseCount={course.curriculum[0].lessons.length}
              savingsPercent={savingsPercent}
            />
          </div>
        )}

        {/* Course detail with direct Buy Now / Register button */}
        <CourseDetailClient course={course} />

        {/* Features strip */}
        <div className="mt-6 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3">
          <CourseCertificateCard
            courseId={course._id}
            courseTitle={course.title}
            lessonIds={(course.curriculum ?? []).flatMap((s) => s.lessons.map((l) => l._id))}
          />
          {[
            { icon: ListChecks, title: 'اختبارات الدروس', desc: 'لقياس فهمك أولاً بأول' },
            { icon: MessageCircle, title: 'جروب الدورة', desc: 'نقاش وتواصل مع الطلاب' },
            { icon: Lock, title: 'دفع آمن', desc: 'عملية شراء مضمونة' },
          ].map((f) => (
            <div key={f.title} className="surface-card group flex items-center gap-3 p-4">
              <span className="icon-tile h-11 w-11 shrink-0"><f.icon className="h-5 w-5" /></span>
              <span className="leading-tight min-w-0">
                <b className="block text-sm text-text-primary">{f.title}</b>
                <span className="text-xs text-text-muted">{f.desc}</span>
              </span>
            </div>
          ))}
        </div>

        {/* شريط تنقل ثابت بين أقسام الصفحة */}
        <CourseSectionNav
          items={[
            { id: 'course-about', label: 'نبذة عن الدورة' },
            { id: 'course-curriculum', label: 'محتوى الدورة' },
            { id: 'course-instructor', label: 'المدرب' },
            ...(course.showReviews !== false ? [{ id: 'course-reviews', label: 'التقييمات' }] : []),
          ]}
        />

        {/* About This Course */}
        <section id="course-about" className="mt-8 scroll-mt-40">
          <AboutCourseSection course={course} />
        </section>

        {/* Course Content / Curriculum */}
        <section id="course-curriculum" className="mt-8 scroll-mt-40">
          <CurriculumAccordion sections={course.curriculum} courseSlug={course.slug} courseId={course._id} />
        </section>

        {/* Instructor Card */}
        <section id="course-instructor" className="mt-10 scroll-mt-40">
          <h2 className="text-2xl font-extrabold text-text-primary mb-6">المدرب</h2>
          <InstructorCard
            name={course.instructor.name}
            avatar={course.instructor.avatar || ''}
            title={course.instructor.title || 'مدرب معتمد'}
            bio={`${course.instructor.name} هو ${course.instructor.title || 'مدرب وخبير في مجال التسويق'}. يتمتع بخبرة تزيد عن 8 سنوات في مجال التسويق وبناء العلامات التجارية.`}
            stats={[
              {
                label: 'دروس',
                value: `${course.curriculum.reduce((sum, s) => sum + s.lessons.length, 0) || 8}+`,
              },
              { label: 'تقييم', value: `${course.rating}` },
              { label: 'خبرة', value: '٨+ سنوات' },
            ]}
          />
        </section>

        {/* Student Reviews */}
        {course.showReviews !== false && (
          <section id="course-reviews" className="mt-10 scroll-mt-40">
            <h2 className="text-2xl font-extrabold text-text-primary mb-6">تقييمات الطلاب</h2>
            <ReviewSubmitForm courseId={course._id} courseSlug={course.slug} />
            <ReviewsSection
              reviews={reviews}
              averageRating={avgRating}
              totalReviews={reviews.length}
            />
          </section>
        )}

        {/* مساحة لشريط الشراء على الجوال */}
        <div className="h-20 lg:hidden" />

        {/* Trust & Safety */}
        <section className="mt-10 text-center">
          <div className="inline-flex items-center gap-2 text-sm text-text-muted">
            <ShieldCheck className="w-4 h-4 text-success" />
            <span>دفع آمن ومضمون عبر واتساب</span>
          </div>
        </section>
      </div>
    </main>
  );
}
