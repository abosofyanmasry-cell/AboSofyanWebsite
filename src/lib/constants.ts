export const SITE_NAME = 'أبو سفيان – براند ملابس';
export const SITE_DESCRIPTION =
  'خبير براندات الملابس والتسويق الرقمي — أكثر من 8 سنوات خبرة في التصنيع، الهوية البصرية، وبناء البراندات. أساعدك على بدء مشروعك الخاص خطوة بخطوة.';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

// صورة المشاركة الافتراضية (فيسبوك / واتساب / تويتر) — 1200×630
export const DEFAULT_OG_IMAGES = [
  { url: '/images/og-image.jpg', width: 1200, height: 630, alt: SITE_NAME },
];

export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '01005731160';
export const VODAFONE_CASH_NUMBER = '01158807445';
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'abosofyanmasry@gmail.com';
export const CONTACT_PHONE = '01005731160';
export const CONTACT_LOCATION = 'مصر';

export const SOCIAL_LINKS = {
  tiktok: 'https://www.tiktok.com/@brand_malabes',
  twitter: 'https://x.com/abusufyan',
  linkedin: 'https://www.linkedin.com/in/abusufyan',
  instagram: 'https://www.instagram.com/brand_malabes/',
  facebook: 'https://www.facebook.com/brandmlabes',
} as const;

export type NavLink = {
  label: string;
  href: string;
};

export const NAV_LINKS: NavLink[] = [
  { label: 'الرئيسية', href: '/' },
  { label: 'المسارات', href: '/tracks' },
  { label: 'الدورات', href: '/courses' },
  // RTL: العنصر الأبعد في المصفوفة يظهر أقصى اليسار — فالاستشارات على يسار الدورات
  { label: 'الاستشارات', href: '/consultations' },
  { label: 'المقالات', href: '/articles' },
  // { label: 'للمؤسسين', href: '/for-founders' },
  { label: 'عن أبو سفيان', href: '/about' },
];
