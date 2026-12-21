// ============================================================
// About Page — redesigned
// Server Component — data fetched from mock helpers.
// ============================================================

import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_NAME, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { Button } from '@/components/ui';
import { getTimeline } from '@/lib/mock-data';
import { getSiteContent } from '@/actions/site-content';
import { StatsBar } from '@/components/features/StatsBar';
import type { StatItem } from '@/components/features/StatsBar';
import { CTABanner } from '@/components/features/CTABanner';
import { Reveal } from '@/components/features/Reveal';
import { FounderPhoto } from '@/components/features/FounderPhoto';
import { SectionHead } from '@/components/features/SectionHead';
import { JourneyTimeline } from '@/components/features/JourneyTimeline';
import { Target, Eye, BadgeCheck, Quote, ArrowLeft, MessageCircle, Award, Layers } from 'lucide-react';

// ─── Metadata ─────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'عن أبو سفيان',
  description:
    'تعرف على أبو سفيان — خبير التسويق وبناء العلامات التجارية. أكثر من 8 سنوات من الخبرة في مساعدة المؤسسين على تطوير أعمالهم.',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: `عن أبو سفيان | ${SITE_NAME}`,
    description: 'تعرف على أبو سفيان — خبير التسويق وبناء العلامات التجارية.',
  },
};

// ─── Static Data ──────────────────────────────────────────────

const ABOUT_STATS: StatItem[] = [
  { value: '٨+', label: 'سنوات خبرة', icon: <Award /> },
  { value: 'الكثير', label: 'من البراندات ساعدنا في بنائها', icon: <Layers /> },
];

const EXPERTISE = ['التصنيع', 'الهوية البصرية', 'التسويق الرقمي', 'بناء البراندات'];

// ─── Page Component ───────────────────────────────────────────

export default async function AboutPage() {
  const timeline = await getTimeline();
  const siteContent = await getSiteContent();
  const about = siteContent.aboutPage;

  const paragraphs = about.bio.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const [lead, ...rest] = paragraphs;

  return (
    <>
      {/* ── Section 1: Hero / Bio ── */}
      <section className="section relative overflow-hidden">
        <div className="animate-blob-slow pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-accent-500/10 blur-[110px]" />
        <div className="animate-blob pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-navy-500/10 blur-[100px]" />

        <div className="container relative">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Photo */}
            <Reveal className="lg:col-span-5">
              <FounderPhoto
                src={about.photoSrc}
                alt={about.name}
                name={about.name}
                badge={{ value: '٨+', label: 'سنوات خبرة' }}
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </Reveal>

            {/* Bio */}
            <Reveal delay={0.15} className="lg:col-span-7">
              <span className="kicker mb-5">تعرّف على المؤسس</span>
              <h1 className="text-4xl font-black leading-tight tracking-tight md:text-5xl">
                <span className="text-gradient-accent">{about.name}</span>
              </h1>
              <p className="mt-3 text-lg font-bold text-text-secondary md:text-xl">{about.title}</p>

              <div className="relative mt-7 rounded-[var(--radius-md)] border border-glass-white-10 border-r-4 border-r-accent-500 bg-[var(--color-bg-secondary)] px-6 py-6 shadow-sm">
                <Quote className="absolute left-4 top-4 h-9 w-9 text-accent-500/20" />
                {lead && <p className="relative text-base font-semibold leading-loose text-text-primary md:text-lg">{lead}</p>}
                {rest.map((p, i) => (
                  <p key={i} className="relative mt-3 text-sm leading-loose text-text-secondary md:text-base">
                    {p}
                  </p>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {EXPERTISE.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-accent-500/30 bg-accent-500/10 px-3.5 py-1.5 text-sm font-semibold text-accent-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent-500 hover:bg-accent-500 hover:text-white dark:text-accent-300"
                  >
                    <BadgeCheck className="h-4 w-4" />
                    {item}
                  </span>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link href="/courses" className="group inline-block">
                  <Button size="lg" icon={<ArrowLeft className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1.5" />}>
                    تصفح الدورات
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline" size="lg" icon={<MessageCircle className="h-5 w-5" />}>
                    تواصل معي
                  </Button>
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Section 2: Vision & Mission ── */}
      <section className="section pt-0">
        <div className="container">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {[
              { icon: Eye, title: about.visionTitle, text: about.visionText },
              { icon: Target, title: about.missionTitle, text: about.missionText },
            ].map((b, i) => (
              <Reveal key={b.title} delay={i * 0.12}>
                <div className="surface-card group h-full p-7 md:p-8">
                  <span className="icon-tile mb-5 h-14 w-14">
                    <b.icon className="h-7 w-7" />
                  </span>
                  <h3 className="mb-3 text-xl font-extrabold text-text-primary">{b.title}</h3>
                  <p className="leading-loose text-text-secondary">{b.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Section 3: Career Timeline ── */}
      {timeline.length > 0 && (
        <section className="section section-alt relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-30" />
          <div className="container relative">
            <SectionHead
              kicker="رحلتي"
              title="المحطات الرئيسية"
              description="رحلة بدأت منذ أكثر من عقد، كل محطة فيها صنعت خبرة حقيقية من أرض الواقع."
            />
            <JourneyTimeline
              entries={timeline.map((t) => ({ _id: t._id, year: t.year, title: t.title, description: t.description }))}
            />
          </div>
        </section>
      )}

      {/* ── Section 4: Stats Bar ── */}
      <section className="section">
        <div className="container">
          <StatsBar stats={ABOUT_STATS} />
        </div>
      </section>

      {/* ── Section 5: CTA Banner ── */}
      <section className="section">
        <div className="container">
          <CTABanner
            heading="ابدأ رحلة تطوير شركتك اليوم"
            subheading="كل إنجاز عظيم بدأ بخطوة بسيطة…"
            ctaLabel="احجز مكالمتك الاستشارية"
            ctaHref="/contact"
          />
        </div>
      </section>
    </>
  );
}
