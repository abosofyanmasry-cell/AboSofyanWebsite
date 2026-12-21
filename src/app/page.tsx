// ============================================================
// Home Page — 9 Sections
// Server Component — data-dependent sections use client
// sub-components with TanStack Query or imported JSON.
// ============================================================

import Link from 'next/link';
import {
  Award,
  BookOpen,
  BadgeCheck,
  MessageCircle,
  Users,
  Wrench,
  Briefcase,
  Zap,
  TrendingUp,
  ThumbsUp,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { HeroSection } from '@/components/features/HeroSection';
import { TrustBadgesSection } from '@/components/features/TrustBadgesSection';
import type { TrustBadgeItem } from '@/components/features/TrustBadgesSection';
import { FeaturedCourses } from '@/components/features/FeaturedCourses';
import { ServicesOverview } from '@/components/features/ServicesOverview';
import { AboutMiniBio } from '@/components/features/AboutMiniBio';
import { CTABanner } from '@/components/features/CTABanner';
import { StatsBar } from '@/components/features/StatsBar';
import type { StatItem } from '@/components/features/StatsBar';
import { Reveal } from '@/components/features/Reveal';
import { getSiteContent } from '@/actions/site-content';
import { getMarqueeReviews } from '@/actions/reviews';
import { ReviewsMarquee } from '@/components/features/ReviewsMarquee';
import { getInitialCourses } from '@/lib/initial-courses';
import { MjDecor, MjTape } from '@/components/home/MjDecor';
import { HeroBackdrop } from '@/components/home/HeroBackdrop';
// import { TestimonialCarousel } from '@/components/features/TestimonialCarousel';
// import { MediaAppearancesGrid } from '@/components/features/MediaAppearancesGrid';
// import type { Testimonial, MediaVideo } from '@/types';
// import testimonialsData from '@/data/testimonials.json';
// import mediaVideosData from '@/data/media-videos.json';

// ─── Static Data ──────────────────────────────────────────────

// const testimonials = testimonialsData as Testimonial[];
// const mediaVideos = mediaVideosData as MediaVideo[];

const TRUST_BADGES: TrustBadgeItem[] = [
  {
    icon: <Briefcase className="w-8 h-8" />,
    title: 'خبرة من أرض الواقع',
    description: 'تتعلم من تجارب حقيقية وخطوات تم تطبيقها فعلاً داخل سوق الملابس.',
  },
  {
    icon: <Zap className="w-8 h-8" />,
    title: 'محتوى عملي مباشر',
    description: 'بدون حشو أو تعقيد — كل خطوة قابلة للتنفيذ فوراً على براندك.',
  },
  {
    icon: <TrendingUp className="w-8 h-8" />,
    title: 'ابدأ بنتائج واضحة',
    description: 'ابنِ براندك بثقة وتجنب الأخطاء التي تضيع الوقت والمال.',
  },
];

const SERVICES = [
  {
    icon: <MessageCircle className="w-8 h-8" />,
    title: 'الاستشارات',
    description: 'جلسات فردية أونلاين وأوفلاين لمساعدتك في بناء استراتيجية تسويقية مخصصة لعملك',
    ctaLabel: 'احجز استشارة',
    ctaHref: '/consultations',
  },
  // {
  //   icon: <Users className="w-8 h-8" />,
  //   title: 'للمؤسسين',
  //   description: 'برنامج مكثف لبناء عقلية تسويقية متكاملة — 3 أيام تدريبية جماعية مع تطبيق عملي',
  //   ctaLabel: 'سجل الآن',
  //   ctaHref: '/for-founders',
  // },
  {
    icon: <Wrench className="w-8 h-8" />,
    title: 'ورش العمل',
    description: 'برامج تدريبية تفاعلية قادمة قريباً — ترقبوا المواعيد',
    isComingSoon: true,
  },
];

const CLOSING_STATS: StatItem[] = [
  { value: '٩٨٪', label: 'تقييم إيجابي', icon: <ThumbsUp /> },
  { value: '٨+', label: 'سنوات خبرة', icon: <Award /> },
];

// ─── Page Component ───────────────────────────────────────────

// صفحة ثابتة تُجدَّد كل 5 دقائق (وفورًا عند تعديل المدير للمحتوى أو الدورات)
export const revalidate = 300;

export default async function HomePage() {
  const [content, initialCourses, marqueeReviews] = await Promise.all([
    getSiteContent(),
    getInitialCourses(),
    getMarqueeReviews(),
  ]);

  return (
    <>
      {/* ── Section 1: Hero ── */}
      <div className={content.heroBackground?.enabled ? 'mj-hero mj-hero--scene' : 'mj-hero'}>
      {content.heroBackground?.enabled && <HeroBackdrop />}
      <MjDecor />
      <HeroSection
        colorfulHeadline
        stamp
        topBadge={content.hero.topBadge}
        headline={content.hero.headline}
        accentLine={content.hero.accentLine}
        subheadline={content.hero.subheadline}
        primaryCta={{ label: content.hero.primaryCtaLabel, href: content.hero.primaryCtaHref }}
        secondaryCta={{ label: content.hero.secondaryCtaLabel || '', href: content.hero.secondaryCtaHref || '/consultations' }}
        primaryImage={{
          src: content.hero.primaryImage,
          alt: 'أبو سفيان',
        }}
        secondaryImage={{
          src: content.hero.secondaryImage || '',
          alt: 'أبو سفيان في جلسة تدريبية',
        }}
      />
      </div>
      <MjTape />

      {/* ── Section 2: Trust Badges ── */}
      <section id="after-hero" className="section pt-8 md:pt-12">
        <div className="container">
          <TrustBadgesSection items={TRUST_BADGES} />
        </div>
      </section>

      {/* ── Section 3: Featured Courses (TanStack Query) ── */}
      <FeaturedCourses initialData={initialCourses} />

      {/* ── Section 4: Services Overview ── */}
      <ServicesOverview
        services={SERVICES}
        title={content.servicesSection.title}
        description={content.servicesSection.description}
      />

      {/* ── Section 5: About Mini Bio ── */}
      <section className="section relative overflow-hidden">
        <div className="animate-blob-slow pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-accent-500/10 blur-[100px]" />
        <div className="container">
          <AboutMiniBio
            imageSrc={content.aboutBio.imageSrc}
            imageAlt={content.aboutBio.name}
            name={content.aboutBio.name}
            title={content.aboutBio.title}
            bio={content.aboutBio.bio}
            ctaLabel={content.aboutBio.ctaLabel}
            ctaHref={content.aboutBio.ctaHref}
            highlights={[
              { value: '٨+', label: 'سنوات خبرة' },
              { value: '٩٨٪', label: 'تقييم إيجابي' },
            ]}
            expertise={['التصنيع', 'الهوية البصرية', 'التسويق الرقمي', 'بناء البراندات']}
            secondaryCtaLabel="تواصل معي"
            secondaryCtaHref="/contact"
          />
        </div>
      </section>

      {/* ── Section 6: آراء العملاء (شريط متحرك) ── */}
      <ReviewsMarquee reviews={marqueeReviews} />

      {/* ── Section 7: Media Appearances ── HIDDEN for now */}
      {/*
      <section className="section">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold">الظهور الإعلامي</h2>
            <p className="text-text-secondary mt-2">
              منصات وبرامج
            </p>
          </div>
          <MediaAppearancesGrid
            videos={mediaVideos}
            showViewAll
            viewAllHref="/interviews"
          />
        </div>
      </section>
      */}

      {/* ── Section 8: CTA Banner (Mid-page) ── */}
      <section className="section pt-4">
        <div className="container">
          <CTABanner
            heading={content.ctaBanner.heading}
            subheading={content.ctaBanner.subheading}
            ctaLabel={content.ctaBanner.ctaLabel}
            ctaHref={content.ctaBanner.ctaHref}
          />
        </div>
      </section>

      {/* ── Section 9: Closing Section (Stats + Final CTA) ── */}
      <section className="section relative overflow-hidden">
        <div className="animate-blob absolute top-1/2 -left-40 w-[400px] h-[400px] rounded-full bg-accent-500/10 blur-[100px] pointer-events-none" />
        <div className="animate-blob-slow absolute -bottom-20 -right-20 w-[300px] h-[300px] rounded-full bg-navy-500/10 blur-[80px] pointer-events-none" />

        <div className="container relative z-10">
          {/* Closing Stats */}
          <div className="mb-14">
            <StatsBar stats={CLOSING_STATS} />
          </div>

          {/* Final CTA */}
          <Reveal>
            <div className="surface-card relative mx-auto max-w-3xl overflow-hidden !rounded-[var(--radius-xl)] px-6 py-12 text-center md:px-12 md:py-16 hover:!translate-y-0">
              <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />
              <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-accent-500/15 blur-3xl" />
              <div className="relative mx-auto mb-7 flex items-center justify-center gap-2">
                <span className="h-1 w-14 rounded-full bg-gradient-to-l from-accent-500 to-accent-300" />
                <span className="h-1 w-3 rounded-full bg-accent-500/50" />
              </div>
              <h2 className="relative text-3xl md:text-5xl font-black text-text-primary leading-[1.25] tracking-tight">
                {content.closingSection.heading}{' '}
                <span className="text-gradient-accent">{content.closingSection.highlightedText}</span>
              </h2>
              <p className="relative text-base md:text-lg text-text-secondary mt-5 leading-loose">
                {content.closingSection.subheading}
              </p>
              <div className="relative flex flex-col sm:flex-row gap-4 mt-9 justify-center">
                <Link href="/courses" className="group">
                  <Button
                    size="lg"
                    icon={<ArrowLeft className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1.5" />}
                  >
                    تصفح الدورات الآن
                  </Button>
                </Link>
                <Link href="/consultations">
                  <Button variant="outline" size="lg">
                    احجز استشارتك
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
