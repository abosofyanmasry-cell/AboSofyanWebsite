'use client';

import React, { useState } from 'react';
import {
  Button,
  Badge,
  Card,
  Modal,
  Input,
  Select,
  Checkbox,
  Textarea,
  Accordion,
  Carousel,
  RatingStars,
  PriceDisplay,
  Skeleton,
  ToastProvider,
  useToast,
  Breadcrumbs,
} from '@/components/ui';
import { Header, Footer, MobileDrawer, WhatsAppFloatButton } from '@/components/layout';
import {
  FilterSidebar,
  SortDropdown,
  CategoryTags,
  CourseCard,
  TestimonialCard,
  VideoCard,
  PricingCard,
  StepCard,
  ServiceBlock,
  ValuePropsCard,
  DayCard,
  ProgramDetailsCard,
  StatsBar,
  CTABanner,
  HeroSection,
  TimelineEntry,
  CouponInput,
  UrgencyBlock,
  PricingSection,
  ValuePropsSection,
  TrustBadgesSection,
  HowItWorksSection,
  OutcomesGrid,
  PerksList,
  TestimonialCarousel,
  ReviewsSection,
  CourseHeader,
  CurriculumAccordion,
  PricingBlock,
  BundleBadge,
  InstructorCard,
  MediaAppearancesGrid,
  ServicesOverview,
  AboutMiniBio,
  NewsletterForm,
  ContactForm,
  RegistrationForm,
  LoginForm,
  FoundersRegistrationForm,
  DashboardProfileForm,
} from '@/components/features';
import {
  ShoppingCart,
  Mail,
  User,
  Search,
  Heart,
  Star,
  Check,
  BookOpen,
  Clock,
  Users,
  Award,
  Target,
  Zap,
  Globe,
  MessageCircle,
  Phone,
  MapPin,
  GraduationCap,
  Video,
  Play,
  Calendar,
  ChevronLeft,
  Layers,
} from 'lucide-react';
import type { Course, Testimonial, MediaVideo, ConsultationPlan } from '@/types';

// ── Section Wrapper ──

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-16">
      <h2 className="text-2xl font-semibold text-text-primary mb-6 border-b border-glass-white-10 pb-3">
        {title}
      </h2>
      {children}
    </section>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h3 className="text-sm font-medium text-text-muted mb-4">{title}</h3>
      {children}
    </div>
  );
}

function VariantRow({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-end gap-4 mb-4">{children}</div>;
}

// ── Toast Demo Button ──

function ToastDemo() {
  const { toast } = useToast();
  return (
    <VariantRow>
      <Button onClick={() => toast('تمت العملية بنجاح!', 'success')}>Success Toast</Button>
      <Button onClick={() => toast('حدث خطأ ما!', 'error')}>Error Toast</Button>
      <Button onClick={() => toast('معلومات مهمة', 'info')}>Info Toast</Button>
      <Button onClick={() => toast('تحذير!', 'warning')}>Warning Toast</Button>
    </VariantRow>
  );
}

// ── Mock Data ──

const mockNavItems = [
  { label: 'الرئيسية', href: '/' },
  { label: 'الدورات', href: '/courses' },
  { label: 'الاستشارات', href: '/consultations' },
  { label: 'للمؤسسين', href: '/for-founders' },
  { label: 'عن أبو سفيان', href: '/about' },
];

const mockQuickLinks = [
  { label: 'الرئيسية', href: '/' },
  { label: 'الدورات', href: '/courses' },
  { label: 'المدونة', href: '/blog' },
  { label: 'اتصل بنا', href: '/contact' },
];

const mockServiceLinks = [
  { label: 'استشارات تسويق', href: '/consultations' },
  { label: 'برنامج المؤسسين', href: '/for-founders' },
  { label: 'دورات تدريبية', href: '/courses' },
];

const mockContactInfo = {
  phone: '+20 100 000 0000',
  email: 'hi@example.com',
  location: 'القاهرة، مصر',
};

const mockCategories = [
  { slug: 'branding', name: 'العلامات التجارية', count: 3 },
  { slug: 'marketing', name: 'التسويق', count: 4 },
  { slug: 'personal-brand', name: 'الهوية الشخصية', count: 2 },
  { slug: 'social-media', name: 'التواصل الاجتماعي', count: 3 },
  { slug: 'content', name: 'صناعة المحتوى', count: 2 },
  { slug: 'strategy', name: 'الاستراتيجية', count: 1 },
];

const mockCategoriesSimple = [
  { slug: 'branding', name: 'العلامات التجارية' },
  { slug: 'marketing', name: 'التسويق' },
  { slug: 'personal-brand', name: 'الهوية الشخصية' },
  { slug: 'social-media', name: 'السوشيال ميديا' },
];

const mockCourse: Course = {
  _id: '1',
  slug: 'personal-branding',
  title: 'استراتيجيات العلامة التجارية الشخصية',
  description: 'دورة شاملة لبناء علامتك التجارية الشخصية',
  type: 'course',
  price: 900,
  originalPrice: 2000,
  thumbnail: '',
  categories: ['branding', 'personal-brand'],
  instructor: { name: 'أبو سفيان', avatar: '' },
  rating: 4.86,
  studentCount: 29,
  duration: '12 أسبوع',
  badge: 'popular',
  curriculum: [],
  learnings: [],
  targetAudience: [],
  prerequisites: [],
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

const mockTestimonial: Testimonial = {
  _id: '1',
  name: 'أحمد محمد',
  text: 'دورة ممتازة جداً، استفدت كثيراً من المحتوى المقدم. أنصح بها الجميع.',
  rating: 5,
  source: 'دورة العلامات التجارية',
  avatar: '',
  order: 1,
};

const mockVideo: MediaVideo = {
  _id: '1',
  title: 'كيف تبني علامتك التجارية الشخصية؟',
  platform: 'youtube',
  youtubeUrl: 'https://youtube.com/watch?v=example',
  thumbnail: '',
  description: 'نصائح عملية لبناء الهوية الشخصية',
  order: 1,
};

const mockPlan: ConsultationPlan = {
  _id: '1',
  title: 'استشارة فردية',
  duration: '60 دقيقة',
  type: 'online',
  price: 3000,
  description: 'جلسة استشارية فردية عبر الإنترنت',
  features: ['تقييم الوضع الحالي', 'خطة عمل مخصصة', 'متابعة لمدة أسبوع'],
  isPopular: false,
  idealFor: ['المحترفين', 'أصحاب المشاريع'],
};

const mockFeaturedPlan: ConsultationPlan = {
  _id: '2',
  title: 'باقة متقدمة',
  duration: '3 جلسات',
  type: 'online',
  price: 7500,
  description: 'باقة متكاملة من الجلسات الاستشارية',
  features: ['تقييم شامل', '3 جلسات متعمقة', 'خطة تسويقية متكاملة', 'متابعة شهرية', 'تقرير نهائي'],
  isPopular: true,
  idealFor: ['الشركات الناشئة', 'المدراء التنفيذيين'],
};

const mockStats = [
  { value: '٨٬٠٠٠+', label: 'طلاب' },
  { value: '٥٠+', label: 'دورة تدريبية' },
  { value: '٩٨٪', label: 'رضا العملاء' },
  { value: '١٢+', label: 'عام خبرة' },
];

const mockPlans: ConsultationPlan[] = [
  mockPlan,
  mockFeaturedPlan,
  {
    ...mockPlan,
    _id: '3',
    title: 'استشارة مجموعة',
    duration: 'جلسة واحدة',
    price: 1500,
    description: 'جلسة جماعية',
    isPopular: false,
    features: ['مناقشة جماعية', 'مواد تعليمية'],
  },
];

const mockValuePropsItems = [
  {
    icon: <Target className="w-6 h-6 text-accent-400" />,
    title: 'خطط مخصصة',
    description: 'استراتيجيات مصممة خصيصاً لاحتياجاتك',
  },
  {
    icon: <Zap className="w-6 h-6 text-accent-400" />,
    title: 'نتائج سريعة',
    description: 'تحقق نتائج ملموسة في وقت قياسي',
  },
  {
    icon: <Globe className="w-6 h-6 text-accent-400" />,
    title: 'خبرة عالمية',
    description: 'أفضل الممارسات العالمية في التسويق',
  },
];

const mockDayCardItems = [
  'التعريف بالمفاهيم الأساسية',
  'تحليل السوق',
  'تحديد الجمهور المستهدف',
  'بناء الاستراتيجية',
];

const mockProgramDetails = [
  { icon: <Calendar className="w-5 h-5 text-accent-400" />, label: 'المدة', value: '٣ أيام' },
  {
    icon: <Clock className="w-5 h-5 text-accent-400" />,
    label: 'الساعات',
    value: '١٥ ساعة تدريبية',
  },
  { icon: <Users className="w-5 h-5 text-accent-400" />, label: 'المقاعد', value: '٢٠ مقعداً فقط' },
];

const mockPerks = [
  'شهادة معتمدة عند الإتمام',
  'مواد تدريبية رقمية',
  'مجتمع خاص للمتدربين',
  'دعم ما بعد البرنامج لمدة شهر',
  'خصم ٢٠٪ على البرامج القادمة',
];

const mockTimelineItems = [
  { year: '٢٠٢٤', title: 'إطلاق المنصة', description: 'إطلاق منصة التدريب الإلكتروني' },
  { year: '٢٠٢٣', title: 'جائزة التميز', description: 'الحصول على جائزة التميز في التدريب الرقمي' },
  { year: '٢٠٢٢', title: 'توسع إقليمي', description: 'التوسع في تقديم الخدمات في ٥ دول عربية' },
];

const mockTestimonials: Testimonial[] = [
  mockTestimonial,
  {
    ...mockTestimonial,
    _id: '2',
    name: 'سارة خالد',
    text: 'أسلوب تقديم رائع ومحتوى قيم. أنصح بها الجميع.',
    rating: 4.5,
  },
  {
    ...mockTestimonial,
    _id: '3',
    name: 'عمر حسن',
    text: 'غيرت نظرتي تماماً للتسويق الشخصي.',
    rating: 5,
  },
];

const mockReviews = [
  {
    _id: '1',
    courseId: '1',
    userId: '1',
    name: 'أحمد محمد',
    rating: 5,
    text: 'دورة ممتازة جداً، استفدت كثيراً.',
    createdAt: new Date('2024-01-15'),
  },
  {
    _id: '2',
    courseId: '1',
    userId: '2',
    name: 'سارة خالد',
    rating: 4,
    text: 'محتوى قيم ومنظم.',
    createdAt: new Date('2024-02-20'),
  },
];

const mockCurriculumSections = [
  {
    _id: '1',
    title: 'مقدمة في العلامات التجارية',
    order: 1,
    lessons: [
      { _id: 'l1', title: 'ما هي العلامة التجارية؟', duration: '15:00', isPreview: true, order: 1 },
      { _id: 'l2', title: 'أهمية العلامة التجارية', duration: '20:00', isPreview: false, order: 2 },
      { _id: 'l3', title: 'عناصر العلامة التجارية', duration: '25:00', isPreview: false, order: 3 },
    ],
  },
  {
    _id: '2',
    title: 'استراتيجية العلامة التجارية',
    order: 2,
    lessons: [
      { _id: 'l4', title: 'تحديد الجمهور المستهدف', duration: '20:00', isPreview: false, order: 1 },
      {
        _id: 'l5',
        title: 'بناء قصة العلامة التجارية',
        duration: '30:00',
        isPreview: false,
        order: 2,
      },
    ],
  },
];

const mockOutcomesItems = [
  {
    icon: <Target className="w-6 h-6 text-accent-400" />,
    title: 'تحديد الرؤية',
    description: 'تحديد رؤية واضحة لعلامتك التجارية',
  },
  {
    icon: <Users className="w-6 h-6 text-accent-400" />,
    title: 'فهم الجمهور',
    description: 'فهم عميق لجمهورك المستهدف',
  },
  {
    icon: <Award className="w-6 h-6 text-accent-400" />,
    title: 'تميز تنافسي',
    description: 'بناء ميزة تنافسية مستدامة',
  },
  {
    icon: <Globe className="w-6 h-6 text-accent-400" />,
    title: 'انتشار رقمي',
    description: 'حضور قوي على المنصات الرقمية',
  },
  {
    icon: <MessageCircle className="w-6 h-6 text-accent-400" />,
    title: 'تواصل فعال',
    description: 'استراتيجية تواصل متكاملة',
  },
  {
    icon: <Zap className="w-6 h-6 text-accent-400" />,
    title: 'نمو مستدام',
    description: 'تحقيق نمو مستدام في الأعمال',
  },
];

const mockTrustItems = [
  {
    icon: <Award className="w-6 h-6 text-accent-400" />,
    title: 'مدرب خبير',
    description: 'أكثر من ١٢ عاماً من الخبرة في التسويق والتدريب',
  },
  {
    icon: <BookOpen className="w-6 h-6 text-accent-400" />,
    title: 'محتوى عملي',
    description: 'محتوى تطبيقي يعتمد على حالات دراسية حقيقية',
  },
  {
    icon: <GraduationCap className="w-6 h-6 text-accent-400" />,
    title: 'شهادة معتمدة',
    description: 'شهادة إتمام معتمدة عند الانتهاء من البرنامج',
  },
];

const mockVideos: MediaVideo[] = [
  mockVideo,
  { ...mockVideo, _id: '2', title: 'نصائح التسويق عبر السوشيال ميديا', order: 2 },
  { ...mockVideo, _id: '3', title: 'كيف تصبح مؤثراً في مجالك؟', order: 3 },
];

// ── Section State Wrappers ──

function HeaderSection() {
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const handleNewsletter = async () => {};

  return (
    <>
      <Header
        navItems={mockNavItems}
        isAuthenticated={false}
        isLoadingAuth={false}
        onLoginClick={() => alert('فتح تسجيل الدخول')}
        onMobileMenuToggle={() => setDrawerOpen(true)}
      />
      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setDrawerOpen(false)}
        navItems={mockNavItems}
        isAuthenticated={false}
      />
    </>
  );
}

function FilterSidebarDemo() {
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  return (
    <FilterSidebar
      selectedTypes={selectedTypes}
      selectedCategories={selectedCategories}
      categories={mockCategories}
      onTypeChange={setSelectedTypes}
      onCategoryChange={setSelectedCategories}
      onClear={() => {
        setSelectedTypes([]);
        setSelectedCategories([]);
      }}
    />
  );
}

// ── Main Page ──

export default function PlaygroundPage() {
  const [inputValue, setInputValue] = useState('');
  const [selectedValue, setSelectedValue] = useState('');
  const [isChecked, setIsChecked] = useState(false);
  const [textareaValue, setTextareaValue] = useState('');
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const accordionItems = [
    {
      id: '1',
      title: 'ما هي مدة الدورة؟',
      content: 'مدة الدورة 12 أسبوعاً بمعدل 3 ساعات أسبوعياً.',
    },
    {
      id: '2',
      title: 'هل يوجد شهادة معتمدة؟',
      content: 'نعم، ستحصل على شهادة إتمام معتمدة عند الانتهاء من جميع متطلبات الدورة.',
    },
    {
      id: '3',
      title: 'ما هي طرق الدفع المتاحة؟',
      content: 'يمكنك الدفع عبر التحويل البنكي أو باستخدام بطاقات الائتمان.',
    },
  ];

  const carouselSlides = [
    <Card
      key="1"
      variant="elevated"
      className="p-8 mx-2 text-center min-h-[200px] flex items-center justify-center"
    >
      <div>
        <RatingStars rating={5} reviewCount={12} size="lg" />
        <p className="mt-4 text-text-secondary">
          &ldquo;دورة ممتازة جداً، استفدت كثيراً من المحتوى المقدم.&rdquo;
        </p>
        <p className="mt-2 font-semibold text-text-primary">— أحمد محمد</p>
      </div>
    </Card>,
    <Card
      key="2"
      variant="elevated"
      className="p-8 mx-2 text-center min-h-[200px] flex items-center justify-center"
    >
      <div>
        <RatingStars rating={4.5} reviewCount={8} size="lg" />
        <p className="mt-4 text-text-secondary">
          &ldquo;أسلوب تقديم رائع ومحتوى قيم. أنصح بها الجميع.&rdquo;
        </p>
        <p className="mt-2 font-semibold text-text-primary">— سارة خالد</p>
      </div>
    </Card>,
    <Card
      key="3"
      variant="elevated"
      className="p-8 mx-2 text-center min-h-[200px] flex items-center justify-center"
    >
      <div>
        <RatingStars rating={5} reviewCount={5} size="lg" />
        <p className="mt-4 text-text-secondary">
          &ldquo;غيرت نظرتي تماماً للتسويق الشخصي. شكراً أبو سفيان!&rdquo;
        </p>
        <p className="mt-2 font-semibold text-text-primary">— عمر حسن</p>
      </div>
    </Card>,
  ];

  const stepIcons = [
    <User key="1" className="w-6 h-6 text-accent-400" />,
    <Search key="2" className="w-6 h-6 text-accent-400" />,
    <Target key="3" className="w-6 h-6 text-accent-400" />,
    <Zap key="4" className="w-6 h-6 text-accent-400" />,
  ];

  const newsletterFormStates = [
    { label: 'Idle', state: 'idle' as const },
    { label: 'Success', state: 'success' as const },
    { label: 'Error', state: 'error' as const, error: 'البريد الإلكتروني موجود بالفعل' },
  ];

  const [filterTypes, setFilterTypes] = useState<string[]>([]);
  const [filterCats, setFilterCats] = useState<string[]>([]);

  return (
    <ToastProvider>
      {/* ── Wrap playground body ── */}
      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setDrawerOpen(false)}
        navItems={mockNavItems}
        isAuthenticated={false}
      />

      <main className="container py-8">
        <h1 className="text-4xl font-bold text-gradient-accent mb-2">معرض المكونات — المرحلة ٣</h1>
        <p className="text-text-muted mb-10">
          جميع المكونات المركبة مع جميع المتغيرات والحالات — Layout, Navigation, Feature Cards,
          Content Displays, Section Composites, Forms
        </p>

        {/* ════════════════════════════════════════
            LAYOUT COMPOSITES
        ════════════════════════════════════════ */}
        <Section title="المكونات الهيكلية (Layout)">
          <SubSection title="الهيدر (Header) — جميع الحالات">
            <Header
              navItems={mockNavItems}
              isAuthenticated={false}
              isLoadingAuth={false}
              onLoginClick={() => alert('فتح تسجيل الدخول')}
              onMobileMenuToggle={() => setDrawerOpen(true)}
            />
            <div className="mt-4 space-y-2">
              <p className="text-xs text-text-muted">حالة تحميل المصادقة:</p>
              <Header
                navItems={mockNavItems}
                isAuthenticated={false}
                isLoadingAuth={true}
                onLoginClick={() => {}}
                onMobileMenuToggle={() => {}}
              />
              <p className="text-xs text-text-muted mt-2">حالة مصادقة (اسم مستخدم):</p>
              <Header
                navItems={mockNavItems}
                isAuthenticated={true}
                isLoadingAuth={false}
                userName="أبو سفيان"
                onLoginClick={() => {}}
                onMobileMenuToggle={() => {}}
              />
            </div>
          </SubSection>

          <SubSection title="التذييل (Footer) — جميع المناطق">
            <div className="border border-glass-white-10 rounded-lg overflow-hidden">
              <Footer
                logo="أبو سفيان"
                quickLinks={mockQuickLinks}
                serviceLinks={mockServiceLinks}
                contactInfo={mockContactInfo}
                socialLinks={[
                  {
                    platform: 'Twitter',
                    href: '#',
                    icon: (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    ),
                  },
                  {
                    platform: 'Instagram',
                    href: '#',
                    icon: (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                      </svg>
                    ),
                  },
                  {
                    platform: 'LinkedIn',
                    href: '#',
                    icon: (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                      </svg>
                    ),
                  },
                ]}
              />
            </div>
          </SubSection>

          <SubSection title="واتساب العائم (WhatsAppFloatButton)">
            <p className="text-xs text-text-muted mb-4">
              الزر يظهر في أسفل اليسار مع تأثير spring عند الظهور
            </p>
            <div className="relative h-20 border border-dashed border-glass-white-10 rounded-lg">
              <WhatsAppFloatButton phoneNumber="+201080044424" message="مرحباً" />
            </div>
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            NAVIGATION COMPOSITES
        ════════════════════════════════════════ */}
        <Section title="مكونات التنقل (Navigation)">
          <SubSection title="فتات الخبز (Breadcrumbs)">
            <VariantRow>
              <Breadcrumbs items={[{ label: 'الرئيسية', href: '/' }]} />
              <Breadcrumbs
                items={[
                  { label: 'الرئيسية', href: '/' },
                  { label: 'الدورات', href: '/courses' },
                  { label: 'التسويق' },
                ]}
              />
              <Breadcrumbs
                items={[
                  { label: 'الرئيسية', href: '/' },
                  { label: 'المدونة', href: '/blog' },
                  { label: 'التدوينة الأولى', href: '/blog/post-1' },
                  { label: 'التفاصيل' },
                ]}
              />
            </VariantRow>
          </SubSection>

          <SubSection title="الشريط الجانبي للتصفية (FilterSidebar)">
            <div className="max-w-xs">
              <FilterSidebar
                selectedTypes={filterTypes}
                selectedCategories={filterCats}
                categories={mockCategories}
                onTypeChange={setFilterTypes}
                onCategoryChange={setFilterCats}
                onClear={() => {
                  setFilterTypes([]);
                  setFilterCats([]);
                }}
              />
            </div>
          </SubSection>

          <SubSection title="قائمة الترتيب (SortDropdown)">
            <div className="max-w-xs space-y-4">
              <SortDropdown
                options={[
                  { value: 'newest', label: 'الأحدث' },
                  { value: 'oldest', label: 'الأقدم' },
                  { value: 'price-asc', label: 'السعر: الأقل أولاً' },
                  { value: 'price-desc', label: 'السعر: الأعلى أولاً' },
                ]}
                value="newest"
                onChange={() => {}}
              />
            </div>
          </SubSection>

          <SubSection title="وسوم التصنيفات (CategoryTags)">
            <CategoryTags
              categories={mockCategoriesSimple}
              activeSlug="marketing"
              onSelect={() => {}}
            />
            <div className="mt-3">
              <CategoryTags categories={mockCategoriesSimple} activeSlug="" onSelect={() => {}} />
            </div>
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            FEATURE CARDS
        ════════════════════════════════════════ */}
        <Section title="بطاقات الميزات (Feature Cards)">
          <SubSection title="بطاقة الدورة (CourseCard)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CourseCard
                course={mockCourse}
              />
              <CourseCard
                course={mockCourse}
              />
              <CourseCard
                course={mockCourse}
              />
            </div>
            <p className="text-xs text-text-muted mt-2">حالة التحميل (Loading):</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
              <CourseCard
                course={mockCourse}
                isLoading
              />
              <CourseCard
                course={mockCourse}
                isLoading
              />
              <CourseCard
                course={mockCourse}
                isLoading
              />
            </div>
          </SubSection>

          <SubSection title="بطاقة الشهادة (TestimonialCard)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TestimonialCard testimonial={mockTestimonial} />
              <TestimonialCard testimonial={{ ...mockTestimonial, rating: 4 }} />
              <TestimonialCard
                testimonial={{
                  ...mockTestimonial,
                  text: 'دورة ممتازة جداً استفدت كثيراً من المحتوى المقدم وأنصح بها الجميع. دورة ممتازة جداً استفدت كثيراً من المحتوى المقدم وأنصح بها الجميع. دورة ممتازة جداً استفدت كثيراً من المحتوى المقدم وأنصح بها الجميع.',
                  avatar: '',
                }}
              />
            </div>
          </SubSection>

          <SubSection title="بطاقة الفيديو (VideoCard)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <VideoCard video={mockVideo} onPlay={(v) => alert(`تشغيل: ${v.title}`)} />
              <VideoCard video={{ ...mockVideo, thumbnail: '' }} />
            </div>
          </SubSection>

          <SubSection title="بطاقة السعر (PricingCard)">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <PricingCard plan={mockPlan} onBook={(p) => alert(`حجز: ${p.title}`)} />
              <PricingCard
                plan={mockFeaturedPlan}
                isFeatured
                onBook={(p) => alert(`حجز: ${p.title}`)}
              />
            </div>
          </SubSection>

          <SubSection title="بطاقة الخطوة (StepCard)">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {['سجل الآن', 'اختر الباقة', 'ابدأ التعلم', 'حقق النجاح'].map((title, i) => (
                <StepCard
                  key={i}
                  stepNumber={i + 1}
                  icon={stepIcons[i]}
                  title={title}
                  description={`هذا النص هو وصف مختصر للخطوة رقم ${i + 1}`}
                />
              ))}
            </div>
          </SubSection>

          <SubSection title="بطاقة الخدمة (ServiceBlock)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ServiceBlock
                icon={<MessageCircle className="w-10 h-10 text-accent-400" />}
                title="استشارات تسويق"
                description="جلسات استشارية فردية وجماعية"
                ctaLabel="احجز الآن"
                ctaHref="/consultations"
              />
              <ServiceBlock
                icon={<Users className="w-10 h-10 text-accent-400" />}
                title="برنامج المؤسسين"
                description="برنامج مكثف للمؤسسين والرواد"
                ctaLabel="سجل الآن"
                ctaHref="/for-founders"
              />
              <ServiceBlock
                icon={<Zap className="w-10 h-10 text-accent-400" />}
                title="ورش العمل"
                description="ورش عمل تفاعلية قادمة قريباً"
                isComingSoon
                ctaLabel="قريباً"
                ctaHref="#"
              />
            </div>
          </SubSection>

          <SubSection title="بطاقة القيمة (ValuePropsCard)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mockValuePropsItems.map((item, i) => (
                <ValuePropsCard
                  key={i}
                  icon={item.icon}
                  title={item.title}
                  description={item.description}
                />
              ))}
            </div>
          </SubSection>

          <SubSection title="بطاقة اليوم (DayCard)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <DayCard
                day="اليوم الأول"
                title="أساسيات العلامات التجارية"
                items={mockDayCardItems}
                duration="٥ ساعات"
              />
              <DayCard
                day="اليوم الثاني"
                title="استراتيجية المحتوى"
                items={['التخطيط للمحتوى', 'تقنيات الكتابة', 'التوزيع والترويج']}
                duration="٥ ساعات"
              />
              <DayCard
                day="اليوم الثالث"
                title="التسويق الرقمي"
                items={['إعلانات السوشيال ميديا', 'تحليل البيانات', 'تحسين الحملات']}
                duration="٥ ساعات"
              />
            </div>
          </SubSection>

          <SubSection title="بطاقة تفاصيل البرنامج (ProgramDetailsCard)">
            <div className="max-w-sm">
              <ProgramDetailsCard details={mockProgramDetails} />
            </div>
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            CONTENT DISPLAYS
        ════════════════════════════════════════ */}
        <Section title="عرض المحتوى (Content Displays)">
          <SubSection title="شريط الإحصائيات (StatsBar)">
            <StatsBar stats={mockStats} />
          </SubSection>

          <SubSection title="شريط الدعوة (CTABanner)">
            <CTABanner
              heading="ابدأ رحلتك التعليمية اليوم"
              subheading="سجل الآن واحصل على خصم ٣٠٪ للاشتراك المبكر"
              ctaLabel="سجل الآن"
              ctaHref="/courses"
            />
          </SubSection>

          <SubSection title="قسم البطل (HeroSection)">
            <div className="border border-glass-white-10 rounded-lg overflow-hidden">
              <HeroSection
                headline="ابنِ علامتك التجارية الشخصية مع أبو سفيان"
                gradientWords={['التجارية', 'الشخصية']}
                subheadline="دورات تدريبية واستشارات مهنية في التسويق والإعلام وبناء العلامات التجارية"
                primaryCta={{ label: 'تصفح الدورات', href: '/courses' }}
                secondaryCta={{ label: 'احجز استشارة', href: '/consultations' }}
                primaryImage={{ src: '', alt: '' }}
                socialProof={{ count: '٨٬٠٠٠+', label: 'طالب', avatars: [] }}
              />
            </div>
            <p className="text-xs text-text-muted mt-2">حالة التحميل (Loading):</p>
            <div className="border border-glass-white-10 rounded-lg overflow-hidden mt-2">
              <HeroSection
                headline="..."
                gradientWords={[]}
                subheadline="..."
                primaryCta={{ label: '', href: '#' }}
                primaryImage={{ src: '', alt: '' }}
                isLoading
              />
            </div>
          </SubSection>

          <SubSection title="الخط الزمني (TimelineEntry)">
            <div className="space-y-4">
              {mockTimelineItems.map((item, i) => (
                <TimelineEntry
                  key={i}
                  year={item.year}
                  title={item.title}
                  description={item.description}
                />
              ))}
            </div>
          </SubSection>

          <SubSection title="حقل الكوبون (CouponInput)">
            <div className="max-w-sm space-y-4">
              <CouponInput onApply={(code) => alert(`تطبيق: ${code}`)} state="idle" />
              <CouponInput onApply={() => {}} state="applying" />
              <CouponInput onApply={() => {}} state="valid" />
              <CouponInput onApply={() => {}} state="invalid" errorMessage="كود الخصم غير صالح" />
            </div>
          </SubSection>

          <SubSection title="كتلة الاستعجال (UrgencyBlock)">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <UrgencyBlock totalSpots={20} bookedSpots={15} />
              <UrgencyBlock totalSpots={20} bookedSpots={20} />
              <UrgencyBlock totalSpots={10} bookedSpots={1} />
            </div>
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            SECTION COMPOSITES
        ════════════════════════════════════════ */}
        <Section title="مكونات الأقسام (Section Composites)">
          <SubSection title="قسم الأسعار (PricingSection)">
            <PricingSection
              plans={mockPlans}
              featuredPlanIndex={1}
              onBook={(p) => alert(`حجز: ${p.title}`)}
            />
          </SubSection>

          <SubSection title="قسم القيم (ValuePropsSection)">
            <ValuePropsSection items={mockValuePropsItems} />
          </SubSection>

          <SubSection title="قسم شارات الثقة (TrustBadgesSection)">
            <TrustBadgesSection items={mockTrustItems} />
          </SubSection>

          <SubSection title="قسم كيف يعمل (HowItWorksSection)">
            <HowItWorksSection
              steps={[
                {
                  icon: <User className="w-8 h-8 text-accent-400" />,
                  title: 'سجل الآن',
                  description: 'اختر البرنامج المناسب وسجل عبر الموقع',
                },
                {
                  icon: <Search className="w-8 h-8 text-accent-400" />,
                  title: 'اختر الباقة',
                  description: 'اختر الباقة التي تناسب احتياجاتك',
                },
                {
                  icon: <Target className="w-8 h-8 text-accent-400" />,
                  title: 'ابدأ التعلم',
                  description: 'ابدأ رحلة التعلم مع مواد تفاعلية',
                },
                {
                  icon: <Zap className="w-8 h-8 text-accent-400" />,
                  title: 'حقق النجاح',
                  description: 'طبق ما تعلمته وحقق أهدافك',
                },
              ]}
            />
          </SubSection>

          <SubSection title="شبكة النتائج (OutcomesGrid)">
            <OutcomesGrid items={mockOutcomesItems} />
          </SubSection>

          <SubSection title="قائمة المزايا (PerksList)">
            <PerksList items={mockPerks} />
          </SubSection>

          <SubSection title="شريط الشهادات (TestimonialCarousel)">
            <TestimonialCarousel testimonials={mockTestimonials} autoplay={false} />
          </SubSection>

          <SubSection title="قسم التقييمات (ReviewsSection)">
            <ReviewsSection reviews={mockReviews} averageRating={4.5} totalReviews={2} />
          </SubSection>

          <SubSection title="هيدر الدورة (CourseHeader)">
            <CourseHeader course={mockCourse} />
          </SubSection>

          <SubSection title="الأكورديون التعليمي (CurriculumAccordion)">
            <CurriculumAccordion sections={mockCurriculumSections} courseSlug="sample-course" />
          </SubSection>

          <SubSection title="كتلة السعر (PricingBlock)">
            <div className="max-w-xs">
              <PricingBlock course={mockCourse} />
            </div>
          </SubSection>

          <SubSection title="وسم الحزمة (BundleBadge)">
            <VariantRow>
              <BundleBadge courseCount={3} savingsPercent={40} />
              <BundleBadge courseCount={5} savingsPercent={60} />
            </VariantRow>
          </SubSection>

          <SubSection title="بطاقة المدرب (InstructorCard)">
            <div className="max-w-sm">
              <InstructorCard
                name="أبو سفيان"
                avatar=""
                title="خبير تسويق وعلامات تجارية"
                bio="أكثر من ١٢ عاماً من الخبرة في مجال التسويق وبناء العلامات التجارية"
                stats={[
                  { label: 'طلاب', value: '٨٠٠٠+' },
                  { label: 'دورات', value: '٥٠+' },
                  { label: 'خبرة', value: '١٢+' },
                ]}
              />
            </div>
          </SubSection>

          <SubSection title="شبكة الظهور الإعلامي (MediaAppearancesGrid)">
            <MediaAppearancesGrid videos={mockVideos} showViewAll viewAllHref="/interviews" />
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            BLOCK COMPOSITES
        ════════════════════════════════════════ */}
        <Section title="الكتل (Block Composites)">
          <SubSection title="نظرة عامة على الخدمات (ServicesOverview)">
            <ServicesOverview
              services={[
                {
                  icon: <MessageCircle className="w-10 h-10 text-accent-400" />,
                  title: 'استشارات تسويق',
                  description: 'جلسات استشارية فردية وجماعية',
                  ctaLabel: 'احجز الآن',
                  ctaHref: '/consultations',
                },
                {
                  icon: <Users className="w-10 h-10 text-accent-400" />,
                  title: 'برنامج المؤسسين',
                  description: 'برنامج مكثف للمؤسسين والرواد',
                  ctaLabel: 'سجل الآن',
                  ctaHref: '/for-founders',
                },
                {
                  icon: <Zap className="w-10 h-10 text-accent-400" />,
                  title: 'ورش العمل',
                  description: 'ورش عمل تفاعلية قادمة قريباً',
                  isComingSoon: true,
                  ctaLabel: 'قريباً',
                },
              ]}
            />
          </SubSection>

          <SubSection title="نبذة عن (AboutMiniBio)">
            <AboutMiniBio
              name="أبو سفيان"
              title="خبير تسويق وعلامات تجارية"
              bio="خبير في التسويق وبناء العلامات التجارية مع أكثر من 8 عاماً من الخبرة. أسس وأدار العديد من الحملات التسويقية الناجحة."
              ctaLabel="اعرف المزيد"
              ctaHref="/about"
              imageSrc=""
              imageAlt="أبو سفيان"
            />
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            FORM COMPOSITES
        ════════════════════════════════════════ */}
        <Section title="نماذج الإدخال (Forms)">
          <SubSection title="نموذج النشرة البريدية (NewsletterForm)">
            <div className="max-w-sm space-y-4">
              <p className="text-xs text-text-muted">Idle:</p>
              <NewsletterForm onSubmit={(email) => alert(`تم الاشتراك: ${email}`)} state="idle" />
              <p className="text-xs text-text-muted mt-4">Submitting:</p>
              <NewsletterForm onSubmit={() => {}} state="submitting" />
              <p className="text-xs text-text-muted mt-4">Success:</p>
              <NewsletterForm onSubmit={() => {}} state="success" />
              <p className="text-xs text-text-muted mt-4">Error:</p>
              <NewsletterForm
                onSubmit={() => {}}
                state="error"
                errorMessage="حدث خطأ، حاول مرة أخرى"
              />
            </div>
          </SubSection>

          <SubSection title="نموذج الاتصال (ContactForm)">
            <div className="max-w-lg">
              <ContactForm onSubmit={(data) => alert(`تم الإرسال: ${data.name}`)} state="idle" />
              <div className="mt-4">
                <ContactForm onSubmit={() => {}} state="submitting" />
              </div>
              <div className="mt-4">
                <ContactForm onSubmit={() => {}} state="success" />
              </div>
              <div className="mt-4">
                <ContactForm
                  onSubmit={() => {}}
                  state="error"
                  errorMessage="حدث خطأ أثناء الإرسال"
                />
              </div>
            </div>
          </SubSection>

          <SubSection title="نموذج التسجيل (RegistrationForm)">
            <div className="max-w-lg">
              <RegistrationForm onSubmit={(data) => alert(`مرحباً ${data.name}`)} state="idle" />
              <div className="mt-4">
                <RegistrationForm
                  onSubmit={() => {}}
                  state="error"
                  errorMessage="البريد الإلكتروني مستخدم بالفعل"
                />
              </div>
            </div>
          </SubSection>

          <SubSection title="نموذج تسجيل الدخول (LoginForm)">
            <div className="max-w-sm">
              <LoginForm
                onSubmit={(data) => alert(`تسجيل دخول: ${data.email}`)}
                state="idle"
                onRegisterClick={() => alert('فتح التسجيل')}
              />
              <div className="mt-4">
                <LoginForm onSubmit={() => {}} state="submitting" />
              </div>
              <div className="mt-4">
                <LoginForm
                  onSubmit={() => {}}
                  state="error"
                  errorMessage="البريد الإلكتروني أو كلمة المرور غير صحيحة"
                />
              </div>
            </div>
          </SubSection>

          <SubSection title="نموذج المؤسسين (FoundersRegistrationForm)">
            <div className="max-w-lg">
              <FoundersRegistrationForm
                onSubmit={(data) => alert(`تم التسجيل: ${data.name}`)}
                state="idle"
              />
            </div>
          </SubSection>

          <SubSection title="نموذج تعديل الملف الشخصي (DashboardProfileForm)">
            <div className="max-w-lg">
              <DashboardProfileForm
                user={{ name: 'أبو سفيان', email: 'hi@example.com', phone: '+201000000000' }}
                onSave={(data) => alert(`حفظ: ${data.name}`)}
                state="idle"
              />
              <div className="mt-4">
                <DashboardProfileForm
                  user={{ name: 'أبو سفيان', email: 'hi@example.com' }}
                  onSave={() => {}}
                  state="saving"
                />
              </div>
              <div className="mt-4">
                <DashboardProfileForm
                  user={{ name: 'أبو سفيان', email: 'hi@example.com' }}
                  onSave={() => {}}
                  state="success"
                />
              </div>
            </div>
          </SubSection>
        </Section>

        {/* ════════════════════════════════════════
            PHASE 2 PRIMITIVES (summary)
        ════════════════════════════════════════ */}
        <Section title="المكونات الأساسية — المرحلة ٢ (خلاصة)">
          <SubSection title="الأزرار (Button)">
            <VariantRow>
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
            </VariantRow>
            <VariantRow>
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" icon={<Heart size={18} />} aria-label="Heart" />
            </VariantRow>
            <VariantRow>
              <Button icon={<ShoppingCart size={16} />}>اشترِ الآن</Button>
              <Button disabled>معطل</Button>
              <Button loading>جارٍ التحميل</Button>
            </VariantRow>
          </SubSection>

          <SubSection title="الشارات (Badge)">
            <VariantRow>
              <Badge variant="default">جديد</Badge>
              <Badge variant="success">وفر ٣٠٪</Badge>
              <Badge variant="warning">محدود</Badge>
              <Badge variant="error">نفد</Badge>
              <Badge variant="outline">مجمعة</Badge>
            </VariantRow>
          </SubSection>

          <SubSection title="التقييم (RatingStars)">
            <VariantRow>
              <RatingStars rating={4.5} reviewCount={29} size="sm" />
              <RatingStars rating={4.5} reviewCount={29} size="md" />
              <RatingStars rating={4.5} reviewCount={29} size="lg" />
            </VariantRow>
            <VariantRow>
              <RatingStars rating={5} />
              <RatingStars rating={4} />
              <RatingStars rating={3.5} />
              <RatingStars rating={0} />
            </VariantRow>
          </SubSection>

          <SubSection title="عرض السعر (PriceDisplay)">
            <VariantRow>
              <PriceDisplay price={99} originalPrice={149} size="sm" />
              <PriceDisplay price={199} originalPrice={299} size="md" />
              <PriceDisplay price={499} originalPrice={799} size="lg" />
            </VariantRow>
            <VariantRow>
              <PriceDisplay price={99} />
            </VariantRow>
          </SubSection>

          <SubSection title="البطاقات (Card)">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card variant="default">
                <Card.Header title="عادية" />
                <Card.Content>
                  <p className="text-sm text-text-secondary">محتوى البطاقة</p>
                </Card.Content>
              </Card>
              <Card variant="interactive">
                <Card.Header title="تفاعلية" />
                <Card.Content>
                  <p className="text-sm text-text-secondary"> hover تتحرك عند</p>
                </Card.Content>
              </Card>
              <Card variant="elevated">
                <Card.Header title="مرتفعة" />
                <Card.Content>
                  <p className="text-sm text-text-secondary">ظل متوهج</p>
                </Card.Content>
              </Card>
              <Card variant="pricing" data-featured="true">
                <Card.Header title="مميزة" />
                <Card.Content>
                  <PriceDisplay price={299} originalPrice={499} size="lg" showSavings />
                </Card.Content>
              </Card>
            </div>
          </SubSection>

          <SubSection title="الأكورديون والشرائح">
            <div className="max-w-2xl space-y-4">
              <Accordion items={accordionItems} type="single" />
              <Carousel slides={carouselSlides} showArrows showDots className="max-w-3xl mx-auto" />
            </div>
          </SubSection>

          <SubSection title="الهيكل العظمي (Skeleton)">
            <div className="space-y-4 max-w-md">
              <Skeleton variant="text" />
              <Skeleton variant="text" width="75%" />
              <Skeleton variant="circular" />
              <Skeleton variant="rectangular" height={100} />
              <Skeleton variant="card" />
            </div>
          </SubSection>

          <SubSection title="الإشعارات (Toast)">
            <ToastDemo />
          </SubSection>
        </Section>
      </main>
    </ToastProvider>
  );
}
