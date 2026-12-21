// ============================================================
// For Founders Page — 12 Sections
// Server Component — data fetched from mock helpers,
// interactive parts delegated to ForFoundersClient.
// ============================================================

import type { Metadata } from 'next';
import { SITE_NAME, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { getTestimonials, getFAQs } from '@/lib/mock-data';
import type { Testimonial, FAQItem } from '@/types';
import { HeroSection } from '@/components/features/HeroSection';
import { ProgramDetailsCard } from '@/components/features/ProgramDetailsCard';
import type { DetailItem } from '@/components/features/ProgramDetailsCard';
import { DayCard } from '@/components/features/DayCard';
import { UrgencyBlock } from '@/components/features/UrgencyBlock';
import { OutcomesGrid } from '@/components/features/OutcomesGrid';
import type { OutcomeItem } from '@/components/features/OutcomesGrid';
import { PerksList } from '@/components/features/PerksList';
import { TestimonialCarousel } from '@/components/features/TestimonialCarousel';
import { Accordion } from '@/components/ui';
import type { AccordionItem } from '@/components/ui/Accordion';
import { ForFoundersClient } from './ForFoundersClient';
import { FoundersRegistrationSection } from './FoundersRegistrationSection';
import {
  Calendar,
  Clock,
  Users,
  Target,
  Award,
  BarChart3,
  Users2,
  BrainCircuit,
  Network,
} from 'lucide-react';
import { Card } from '@/components/ui';

// ─── Metadata ─────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'للمؤسسين — برنامج تدريبي مكثف',
  description:
    'برنامج تدريبي مكثف لمدة 3 أيام للمؤسسين وأصحاب الشركات. غير طريقة تفكيرك… تنجح شركتك!',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: `للمؤسسين | ${SITE_NAME}`,
    description:
      'برنامج تدريبي مكثف لمدة 3 أيام للمؤسسين وأصحاب الشركات.',
  },
};

// ─── Static Data ──────────────────────────────────────────────

const PROGRAM_DETAILS: DetailItem[] = [
  {
    icon: <Calendar className="w-5 h-5" />,
    label: 'التاريخ',
    value: 'يُحدد لاحقاً — سجل اهتمامك',
  },
  {
    icon: <Clock className="w-5 h-5" />,
    label: 'المدة',
    value: '3 أيام تدريبية مكثفة حضورياً',
  },
  {
    icon: <Users className="w-5 h-5" />,
    label: 'المشاركون',
    value: 'أكثر من ١٧٠ مؤسس تم تدريبهم',
  },
];

const CURRICULUM_DAYS = [
  {
    day: 'اليوم الأول',
    title: 'من التفكير إلى الاستراتيجية',
    duration: '٨ ساعات تدريبية',
    items: [
      'فهم استراتيجية التسويق وكيف تبنيها من الصفر',
      'مفهوم التسويق بقيادة المؤسس Founder-Led Marketing',
      'تحليل السوق والمنافسين وبناء الميزة التنافسية',
      'ورشة عمل: بناء استراتيجية تسويقية متكاملة',
    ],
  },
  {
    day: 'اليوم الثاني',
    title: 'من القصة إلى الوصول',
    duration: '٨ ساعات تدريبية',
    items: [
      'أدوات صناعة المحتوى الفيروسي',
      'السرد القصصي للعلامة التجارية للعملاء والمستثمرين',
      'كتابة المحتوى الطويل (Long-form Content)',
      'لينكد إن المتقدّم: تحدّي ٢٠ ألف ظهور',
    ],
  },
  {
    day: 'اليوم الثالث',
    title: 'من الهوية إلى الإدارة',
    duration: '٨ ساعات تدريبية',
    items: [
      'بناء علامة تجارية شخصية قوية',
      'إدارة فرق التسويق باستخدام مؤشرات الأداء KPIs',
      '٨ استراتيجيات تسويقية للوصول لمليون+ عميل',
      'تقييم نهائي وخطة عمل شخصية',
    ],
  },
];

const OUTCOMES: OutcomeItem[] = [
  {
    icon: <BrainCircuit className="w-8 h-8 text-accent" />,
    title: 'عقلية تسويقية حقيقية',
    description: 'تتعلم كيف تفكر كمسوق محترف قبل أن تكون صاحب شركة',
  },
  {
    icon: <BarChart3 className="w-8 h-8 text-accent" />,
    title: 'خطة تسويقية قابلة للتنفيذ',
    description: 'تخرج بخطة تسويقية مبنية على بيانات حقيقية وجاهزة للتطبيق',
  },
  {
    icon: <Award className="w-8 h-8 text-accent" />,
    title: 'علامة تجارية شخصية قوية',
    description: 'تبني هوية شخصية تميزك في سوقك وتجذب عملاءك',
  },
  {
    icon: <Users2 className="w-8 h-8 text-accent" />,
    title: 'إدارة فريق ووكالة',
    description: 'تتعلم كيف تدير فرق التسويق والوكالات بفعالية وكفاءة',
  },
  {
    icon: <Network className="w-8 h-8 text-accent" />,
    title: 'شبكة مؤسسين',
    description: 'تنضم لمجموعة مؤسسين يواجهون نفس التحديات ويتبادلون الخبرات',
  },
  {
    icon: <Target className="w-8 h-8 text-accent" />,
    title: 'نتائج مضمونة',
    description: 'استراتيجيات مثبتة مع أكثر من ١٧٠ مؤسس سابق',
  },
];

const PERKS = [
  'انضم لمجتمع المؤسسين الحصري',
  'متابعة ما بعد التدريب',
  'مشاركة تجارب حقيقية من مشاركين سابقين',
  'كتاب التدريب (دليل عملي)',
  'خصم على الدورات الأونلاين',
];

const FOR_FOUNDERS_PLANS = [
  {
    _id: 'ff-plan-1',
    title: 'Go Through',
    duration: '3 أيام',
    type: 'offline' as const,
    price: 15500,
    description: 'الباقة الأساسية التي تمنحك كل ما تحتاج لبدء رحلتك التسويقية',
    idealFor: ['المؤسسين', 'أصحاب الشركات الناشئة'],
    features: [
      'حضور 3 أيام تدريبية كاملة',
      'كتاب التدريب العملي',
      'عضوية مجتمع المؤسسين',
      'خطة متابعة شخصية',
    ],
    isPopular: false,
  },
  {
    _id: 'ff-plan-2',
    title: 'Deep In',
    duration: '3 أيام + استشارة',
    type: 'offline' as const,
    price: 19200,
    description: 'الباقة الشاملة مع استشارة فردية ووصول مدى الحياة لجميع الدورات',
    idealFor: ['المؤسسين الطموحين', 'من يحتاج دعماً متواصلاً'],
    features: [
      'كل ما في الباقة الأساسية',
      'جلسة استشارية فردية (ساعة بعد البرنامج)',
      'وصول مدى الحياة لجميع الدورات الأونلاين',
      'تقرير استراتيجي مخصص',
      'متابعة لمدة شهر كامل',
    ],
    isPopular: true,
  },
];

// ─── Page Component ───────────────────────────────────────────

export default async function ForFoundersPage() {
  const [testimonials, faqItems] = await Promise.all([
    getTestimonials() as Promise<Testimonial[]>,
    getFAQs('for-founders') as Promise<FAQItem[]>,
  ]);

  const accordionItems: AccordionItem[] = faqItems.map((faq) => ({
    id: faq._id,
    title: faq.question,
    content: <p className="text-text-secondary leading-relaxed">{faq.answer}</p>,
  }));

  return (
    <>
      {/* ── Section 1: Hero ── */}
      <HeroSection
        headline="غير طريقة تفكيرك… شركتك تنجح!"
        gradientWords={['طريقة تفكيرك', 'تنجح']}
        subheadline="مهما غيرت شركات أو موظفين أو أنفقت من أموال، النتائج لن تتغير حتى تغير عقليتك كمؤسس!"
        primaryCta={{ label: 'احجز مقعدك', href: '#form' }}
        secondaryCta={{ label: 'تفاصيل البرنامج', href: '#details' }}
        primaryImage={{
          src: '/images/about/profile-full.jpg',
          alt: 'أبو سفيان - برنامج للمؤسسين',
        }}
      />

      {/* ── Section 2: Intro Video ── */}
      <section className="section">
        <div className="container max-w-4xl">
          <p className="text-center text-lg font-medium text-text-primary mb-6">
            إذا ما تحب تقرأ… شاهد الفيديو
          </p>
          <Card className="rounded-[var(--radius-lg)] overflow-hidden">
            <div className="aspect-video relative bg-dark-400 flex items-center justify-center">
              <div className="text-center p-8">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-accent/20 flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-accent"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <p className="text-text-muted">فيديو تعريفي — قريباً</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* ── Section 3: Program Details ── */}
      <section id="details" className="section">
        <div className="container max-w-3xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold">البرنامج التدريبي</h2>
          </div>
          <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 md:p-8 mb-8">
            <p className="text-text-secondary leading-relaxed mb-4">
              هل تشعر أنك عالق في نفس النتائج التسويقية؟ المشكلة ليست في السوق أو
              المنافسين — المشكلة في العقلية. هذا البرنامج صُمم خصيصاً للمؤسسين
              الذين يريدون تغيير طريقة تفكيرهم في التسويق وبناء علاماتهم التجارية.
            </p>
            <div className="space-y-3">
              {[
                'كيف تبني استراتيجية تسويقية من الصفر',
                'كيف تكون المسوق الأول لعلامتك التجارية',
                'كيف تبني فريق تسويق يحقق أهدافك',
                'كيف تصنع محتوى يصل لملايين العملاء',
                'كيف تدير ميزانيتك التسويقية بذكاء',
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
                  <span className="text-text-primary">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <ProgramDetailsCard details={PROGRAM_DETAILS} />
        </div>
      </section>

      {/* ── Section 4: 3-Day Curriculum ── */}
      <section className="section">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold">محاور البرنامج التدريبي</h2>
            <p className="text-text-secondary mt-2">
              ٣ أيام تدريبية مكثفة — من النظرية إلى التطبيق
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {CURRICULUM_DAYS.map((day, index) => (
              <DayCard
                key={index}
                day={day.day}
                title={day.title}
                items={day.items}
                duration={day.duration}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Section 5: Urgency Block ── */}
      <section className="section">
        <div className="container max-w-xl">
          <UrgencyBlock totalSpots={16} bookedSpots={11} />
        </div>
      </section>

      {/* ── Section 6: Outcomes ── */}
      <section className="section">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold">ماذا ستكسب من البرنامج؟</h2>
            <p className="text-text-secondary mt-2">نتائج ملموسة بعد ٣ أيام فقط</p>
          </div>
          <OutcomesGrid items={OUTCOMES} />
        </div>
      </section>

      {/* ── Section 7: Perks ── */}
      <section className="section">
        <div className="container max-w-2xl">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold">مميزات البرنامج</h2>
          </div>
          <PerksList items={PERKS} />
        </div>
      </section>

      {/* ── Section 8: Pricing Packages ── */}
      <section className="section">
        <div className="container">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold">باقات التدريب</h2>
            <p className="text-text-secondary mt-2">اختر الباقة المناسبة لك</p>
          </div>
          <ForFoundersClient plans={FOR_FOUNDERS_PLANS} />
        </div>
      </section>

      {/* ── Section 9: Testimonials ── HIDDEN for now */}
      {/*
      {testimonials.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold">من مؤسسين حضروا من قبلك</h2>
              <p className="text-text-secondary mt-2">
                ماذا يقول المشاركون عن تجربتهم
              </p>
            </div>
            <TestimonialCarousel testimonials={testimonials} autoplay />
          </div>
        </section>
      )}
      */}

      {/* ── Section 10: Registration Form (#form) ── */}
      <section id="form" className="section">
        <div className="container max-w-xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl font-bold">احجز مقعدك قبل اكتمال العدد</h2>
            <p className="text-text-secondary mt-2">
              المقاعد محدودة — سجل الآن لضمان مكانك في الدفعة القادمة
            </p>
          </div>
          <FoundersRegistrationSection />
        </div>
      </section>

      {/* ── Section 11: FAQ ── */}
      {faqItems.length > 0 && (
        <section className="section">
          <div className="container max-w-3xl">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold">أسئلة شائعة</h2>
              <p className="text-text-secondary mt-2">
                إجابات لأكثر الأسئلة شيوعاً عن البرنامج
              </p>
            </div>
            <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-4 md:p-6">
              <Accordion items={accordionItems} type="single" />
            </div>
          </div>
        </section>
      )}

      {/* ── Section 12: Closing CTA ── */}
      <section className="section">
        <div className="container text-center">
          <h2 className="text-3xl md:text-4xl font-bold">
            ابدأ بالتفكير{' '}
            <span className="text-gradient-accent">كمؤسس يفهم التسويق</span>
          </h2>
          <p className="text-text-secondary mt-4 max-w-xl mx-auto">
            البرنامج القادم محدود المقاعد. سجل الآن لتضمن مقعدك وابدأ رحلة
            تغيير عقليتك التسويقية.
          </p>
          <div className="mt-8">
            <a href="#form">
              <button
                type="button"
                className="inline-flex items-center justify-center h-12 px-8 text-base font-semibold rounded-[var(--radius-md)] bg-accent-500 text-white hover:bg-accent-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 transition-colors duration-150"
              >
                احجز مقعدك الآن
              </button>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
