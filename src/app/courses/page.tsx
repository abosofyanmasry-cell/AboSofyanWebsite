import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Award, BookOpen, LineChart, MessageCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { CourseCatalogClient } from '@/components/features/CourseCatalogClient';
import { getInitialCourses } from '@/lib/initial-courses';
import { getCategories } from '@/lib/mock-data';
import { DEFAULT_OG_IMAGES } from '@/lib/constants';
import '@/components/features/catalog.css';

export const metadata: Metadata = {
  title: 'الدورات التدريبية',
  description:
    'تصفح مكتبة دورات بناء براند الملابس: دروس واضحة وتدريبات عملية وشهادة موثّقة عند الإتمام، مع إمكانية سؤال المحاضر مباشرة. اختر دورتك الآن.',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: 'الدورات التدريبية | أبو سفيان',
    description:
      'تصفح مكتبة دورات بناء براند الملابس: دروس واضحة وتدريبات عملية وشهادة موثّقة عند الإتمام، مع إمكانية سؤال المحاضر مباشرة. اختر دورتك الآن.',
  },
};

function CatalogSkeleton() {
  return (
    <div>
      <Skeleton variant="rectangular" height="84px" className="mb-6 rounded-[28px]" />
      <div className="cc-grid">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} variant="card" className="rounded-[24px]" />
        ))}
      </div>
    </div>
  );
}

// صفحة ثابتة تُجدَّد كل 5 دقائق (وفورًا عند تعديل الدورات)
export const revalidate = 300;

const CHECKS = [
  { icon: Award, text: 'شهادة موثّقة عند إتمام الدورة' },
  { icon: MessageCircle, text: 'اسأل المحاضر مباشرة وتواصل معه' },
  { icon: LineChart, text: 'تابع تقدّمك وتعلّم في وقتك' },
];

export default async function CoursesPage() {
  // الدورات والتصنيفات تُجلب على السيرفر فيظهر الكتالوج جاهزًا بدون هيكل تحميل ثانٍ
  const [initialCourses, initialCategories] = await Promise.all([
    getInitialCourses(),
    getCategories().catch(() => undefined),
  ]);

  // إحصائيات حقيقية من بيانات الدورات (لا أرقام ثابتة)
  const courses = initialCourses ?? [];
  const instructorsCount = new Set(courses.map((c) => c.instructor?.name?.trim()).filter(Boolean)).size;
  const studentsCount = courses.reduce((sum, c) => sum + (c.studentCount || 0), 0);
  const fmt = (n: number) => n.toLocaleString('ar-EG');

  const stats = [
    { value: fmt(courses.length), label: courses.length === 1 ? 'دورة' : 'دورات' },
    { value: fmt(instructorsCount), label: instructorsCount === 1 ? 'محاضر' : 'محاضرون' },
    studentsCount > 0
      ? { value: `+${fmt(studentsCount)}`, label: 'طالب' }
      : { value: fmt(initialCategories?.length ?? 0), label: 'تصنيفات' },
    { value: '١٠٠٪', label: 'بالعربي' },
  ];

  return (
    <main className="section py-8">
      <div className="container">
        {/* ── الهيرو ── */}
        <header className="cat-hero">
          <div className="cat-hero-text">
            <span className="cat-pill">
              <BookOpen size={16} aria-hidden="true" />
              مكتبة دورات تُحدَّث باستمرار
            </span>
            <h1 className="cat-h1">
              دورات بناء <mark>براند الملابس</mark> من الصفر
            </h1>
            <p className="cat-lead">
              تابع سلسلة دروس واضحة ومركّزة مع أبو سفيان، ثم طبّق ما تعلمته على مشروعك الحقيقي، من أي مكان وعلى أي جهاز.
            </p>

            <ul className="cat-checks">
              {CHECKS.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <span>
                    <Icon size={14} aria-hidden="true" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="cat-ctas">
              <a href="#catalog" className="cat-btn cat-btn-primary">
                تصفح الدورات
                <ArrowLeft size={18} aria-hidden="true" />
              </a>
              <Link href="/tracks" className="cat-btn cat-btn-ghost">
                تعلّم ضمن مسار
              </Link>
            </div>

            <ul className="cat-stats">
              {stats.map((s) => (
                <li key={s.label}>
                  <b>{s.value}</b>
                  <span>{s.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="cat-hero-art">
            <Image
              src="/images/courses/courses-hero.webp"
              alt="متجر ملابس إلكتروني: قمصان وهوديز وحقيبة تسوّق وصندوق شحن"
              width={1536}
              height={1024}
              priority
              sizes="(max-width: 900px) 92vw, 560px"
              className="cat-hero-img"
            />
          </div>
        </header>

        {/* ── كتالوج الدورات ── */}
        <section id="catalog" aria-labelledby="catalog-title" style={{ scrollMarginTop: '6rem' }}>
          <div className="cat-head">
            <span className="kicker">مكتبة الدورات</span>
            <h2 id="catalog-title" className="cat-h2">
              اختر الدورة المناسبة لك
            </h2>
            <p className="cat-sub">ابحث باسم الدورة أو المحاضر، أو صفِّ النتائج بالتصنيف.</p>
          </div>

          <Suspense fallback={<CatalogSkeleton />}>
            <CourseCatalogClient initialCourses={initialCourses} initialCategories={initialCategories} />
          </Suspense>
        </section>

        {/* ── دعوة للانتقال إلى المسارات ── */}
        <aside className="cat-cta">
          <div>
            <h2>تريد خطة واضحة بدل دورات متفرقة؟</h2>
            <p>المسارات تجمع الدورات بالترتيب الصحيح، مع تطبيق عملي وشهادة إتمام للمسار كاملًا.</p>
          </div>
          <div className="cat-ctas">
            <Link href="/tracks" className="cat-btn cat-btn-primary">
              تصفح المسارات
              <ArrowLeft size={18} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
