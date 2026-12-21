// ============================================================
// Consultations Page — 7 Sections
// Server Component — data fetched from mock helpers,
// interactive "onBook" delegated to ConsultationsClient.
// ============================================================

import type { Metadata } from 'next';
import { SITE_NAME, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { getConsultationPlans, getTestimonials, getFAQs } from '@/lib/mock-data';
import { getSiteContent } from '@/actions/site-content';
import type { ConsultationPlan, Testimonial, FAQItem } from '@/types';
import { HeroSection } from '@/components/features/HeroSection';
import { ValuePropsSection } from '@/components/features/ValuePropsSection';
import type { ValuePropsSectionProps } from '@/components/features/ValuePropsSection';
import { HowItWorksSection } from '@/components/features/HowItWorksSection';
import type { HowItWorksSectionProps } from '@/components/features/HowItWorksSection';
import { StatsBar } from '@/components/features/StatsBar';
import type { StatItem } from '@/components/features/StatsBar';
import { TestimonialCarousel } from '@/components/features/TestimonialCarousel';
import { SectionHead } from '@/components/features/SectionHead';
import { CTABanner } from '@/components/features/CTABanner';
import { ConsultationsClient } from './ConsultationsClient';
import {
  MessageCircle,
  Target,
  TrendingUp,
  Search,
  Send,
  CalendarCheck,
  UserCheck,
  ShieldCheck,
  Wallet,
  Clock,
} from 'lucide-react';

// ─── Metadata ─────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'الاستشارات',
  description:
    'ابدأ بشكل صح من أول خطوة — استشارات فردية أونلاين وأوفلاين مع أبو سفيان لمساعدتك على بناء وتطوير براند الملابس الخاص بك.',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: `الاستشارات | ${SITE_NAME}`,
    description: 'ابدأ بشكل صح من أول خطوة — استشارات فردية أونلاين وأوفلاين مع أبو سفيان.',
  },
};

// ─── Static Data ──────────────────────────────────────────────

const VALUE_PROPS: ValuePropsSectionProps['items'] = [
  {
    icon: <MessageCircle className="w-8 h-8" />,
    title: 'تطبيق عملي',
    description: 'جلسات عملية يمكنك تطبيقها فوراً على مشروعك الخاص — لا نظريات فقط',
  },
  {
    icon: <Target className="w-8 h-8" />,
    title: 'دعم شخصي',
    description: 'دعم شخصي مباشر لمساعدتك في تجاوز التحديات التي تواجهها في رحلتك التسويقية',
  },
  {
    icon: <TrendingUp className="w-8 h-8" />,
    title: 'نتائج ملموسة',
    description: 'حقق أهدافك بسرعة ووضوح من خلال خطط تسويقية مخصصة لعملك',
  },
];

const HOW_IT_WORKS: HowItWorksSectionProps['steps'] = [
  {
    icon: <Search className="w-8 h-8" />,
    title: 'اختر الباقة',
    description: 'تصفح الباقات المتاحة واختر ما يناسب احتياجاتك ووقتك',
  },
  {
    icon: <Send className="w-8 h-8" />,
    title: 'اضغط احجز الآن',
    description: 'بمجرد اختيار الباقة، انقر على زر "احجز الآن"',
  },
  {
    icon: <MessageCircle className="w-8 h-8" />,
    title: 'أرسل بياناتك عبر واتساب',
    description: 'ستُفتح محادثة واتساب مباشرة معنا لإتمام الحجز',
  },
  {
    icon: <CalendarCheck className="w-8 h-8" />,
    title: 'تأكيد الموعد',
    description: 'سيتم تأكيد موعد جلستك بعد التواصل عبر واتساب',
  },
];

const TRUST_ITEMS = [
  { icon: ShieldCheck, title: 'حجز مضمون', desc: 'تأكيد رسمي لموعدك عبر واتساب' },
  { icon: Wallet, title: 'دفع مرن', desc: 'فودافون كاش أو حسب الاتفاق' },
  { icon: Clock, title: 'رد سريع', desc: 'نرد عليك في أقرب وقت' },
];

const CONSULTATION_STATS: StatItem[] = [
  { value: '٨+', label: 'سنوات خبرة' },
  { value: 'دعم', label: 'متابعة شخصية' },
];

// ─── Page Component ───────────────────────────────────────────

export default async function ConsultationsPage() {
  const [plans, testimonials, faqItems, siteContent] = await Promise.all([
    getConsultationPlans() as Promise<ConsultationPlan[]>,
    getTestimonials() as Promise<Testimonial[]>,
    getFAQs('consultations') as Promise<FAQItem[]>,
    getSiteContent(),
  ]);
  const hero = siteContent.consultationsHero;

  return (
    <>
      {/* ── Section 1: Hero ── */}
      <HeroSection
        topBadge="استشارات فردية مع أبو سفيان"
        headline={hero.headline}
        gradientWords={[hero.headline]}
        subheadline={hero.subheadline}
        primaryCta={{ label: 'احجز استشارتك الآن', href: '#consultations' }}
        secondaryCta={{ label: 'كيف تتم الجلسة؟', href: '#how-it-works' }}
        primaryImage={{
          src: '/images/consultations/coaching-setting.jpg',
          alt: 'أبو سفيان في جلسة استشارية',
        }}
      />

      {/* ── Section 2: Value Props ── */}
      <section id="after-hero" className="section scroll-mt-24">
        <div className="container">
          <SectionHead
            kicker="لماذا الاستشارات؟"
            title="ليه تختار الاستشارات مع أبو سفيان؟"
            description="سواء كنت لسه بتبدأ، أو عندك براند أو محل ملابس بالفعل، الاستشارات هتساعدك تفهم السوق بشكل أفضل، تتجنب الأخطاء الشائعة، وتطوّر مشروعك بخطوات عملية واضحة."
          />
          <ValuePropsSection items={VALUE_PROPS} />
        </div>
      </section>

      {/* ── Section 3: Pricing Plans (anchor #consultations) ── */}
      <section id="consultations" className="section relative scroll-mt-24 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full bg-gradient-to-b from-transparent via-[var(--accent-soft)] to-transparent opacity-70" />
        <div className="container relative">
          <SectionHead
            kicker="الباقات"
            title="باقات تناسب وقتك واحتياجاتك"
            description="اختر الباقة المناسبة لك وابدأ رحلتك بخطوة واضحة"
          />
          <ConsultationsClient plans={plans} />

          {/* شريط الثقة */}
          <ul className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-3">
            {TRUST_ITEMS.map(({ icon: Icon, title, desc }) => (
              <li
                key={title}
                className="flex items-center gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4"
              >
                <span className="icon-tile h-11 w-11 shrink-0">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 leading-tight">
                  <b className="block text-sm text-text-primary">{title}</b>
                  <span className="text-xs text-text-muted">{desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Section 4: How It Works ── */}
      <section id="how-it-works" className="section scroll-mt-24">
        <div className="container">
          <SectionHead
            kicker="خطوات بسيطة"
            title="ابدأ جلستك في خطوات واضحة"
            description="أربع خطوات بسيطة للبدء"
          />
          <HowItWorksSection steps={HOW_IT_WORKS} hideHeading />
        </div>
      </section>

      {/* ── Section 5: Stats Bar ── */}
      <section className="section">
        <div className="container">
          <StatsBar stats={CONSULTATION_STATS} />
        </div>
      </section>

      {/* ── Section 6: Testimonials ── HIDDEN for now */}
      {/*
      {testimonials.length > 0 && (
        <section className="section">
          <div className="container">
            <SectionHead kicker="آراء العملاء" title="عملاء حقيقيون، تجارب حقيقية" description="ماذا يقول العملاء عن الاستشارات" />
            <TestimonialCarousel testimonials={testimonials} autoplay />
          </div>
        </section>
      )}
      */}

      {/* ── Section 7: FAQ ── */}
      <section className="section">
        <div className="container max-w-3xl">
          <SectionHead
            kicker="الأسئلة الشائعة"
            title="أسئلة قد تخطر ببالك"
            description="إجابات لأكثر الأسئلة شيوعاً"
          />
          <FAQSection items={faqItems} />
        </div>
      </section>

      {/* ── Section 8: Final CTA ── */}
      <section className="section">
        <div className="container">
          <CTABanner
            heading="جاهز تبدأ بشكل صح؟"
            subheading="احجز جلستك الآن وخلّينا نرسم معًا الخطوة الجاية لبراندك."
            ctaLabel="احجز استشارتك الآن"
            ctaHref="#consultations"
          />
        </div>
      </section>
    </>
  );
}

// ─── FAQ Section (Server-Compatible) ──────────────────────────

import { Accordion } from '@/components/ui';
import type { AccordionItem } from '@/components/ui/Accordion';

function FAQSection({ items }: { items: FAQItem[] }) {
  if (!items || items.length === 0) return null;

  const accordionItems: AccordionItem[] = items.map((faq) => ({
    id: faq._id,
    title: faq.question,
    content: <p className="text-text-secondary leading-relaxed">{faq.answer}</p>,
  }));

  return (
    <div className="panel !p-4 md:!p-6">
      <Accordion items={accordionItems} type="single" />
    </div>
  );
}
