import type { Metadata } from 'next';
import Script from 'next/script';
import { Cairo, Amiri } from 'next/font/google';
import { Providers } from '@/components/providers';
import { HeaderClient } from '@/components/layout/HeaderClient';
import { FooterClient } from '@/components/layout/FooterClient';
import { WhatsAppFloatButton } from '@/components/layout/WhatsAppFloatButton';
import { QuranAyahWidget } from '@/components/layout/QuranAyahWidget';
import { LoginModal } from '@/components/layout/LoginModal';
import { HideOnChat } from '@/components/layout/HideOnChat';
import { OffscreenAnimationPause } from '@/components/providers/OffscreenAnimationPause';
import { PromoProvider } from '@/components/layout/PromoProvider';
import { PromoBar } from '@/components/layout/PromoBar';
import { OccasionProvider } from '@/components/occasion/OccasionProvider';
import { OccasionHeaderDecor, OccasionAmbient } from '@/components/occasion/OccasionDecor';
import { ToastProvider } from '@/components/ui/Toast';
import { WHATSAPP_NUMBER, SITE_NAME, SITE_URL, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { getSiteContent } from '@/actions/site-content';
import { buildThemeCss } from '@/lib/theme-css';
import './globals.css';
import './classic.css';
import './occasions.css';
import './theme-mujtahid.css'; // الثيم الحديث — الافتراضي، والمدير يقدر يبدّله بالقديم من "محتوى الموقع"

// Arabic-first fonts — correctly shape Arabic ligatures/diacritics
// (system-ui alone can misrender Arabic on some platforms/printers).
const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
});
const amiri = Amiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

const baseMetadata: Metadata = {
  // مطلوب لتحويل مسار صورة المشاركة إلى رابط كامل (og:image لازم يكون رابط مطلق)
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — خبير براندات الملابس والتسويق الرقمي`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'أبو سفيان — خبير براندات الملابس والتسويق الرقمي. أكثر من 8 سنوات خبرة في التصنيع، الهوية البصرية، وبناء البراندات. أساعدك على بدء مشروعك الخاص خطوة بخطوة.',
  keywords: [
    'براندات ملابس',
    'تسويق رقمي',
    'هوية بصرية',
    'تصنيع ملابس',
    'مشاريع صغيرة',
    'أبو سفيان',
    'brand malabes',
    'clothing brand',
  ],
  openGraph: {
    title: `${SITE_NAME} — خبير براندات الملابس والتسويق الرقمي`,
    description:
      'أكثر من 8 سنوات خبرة في التصنيع، الهوية البصرية، وبناء البراندات. أساعدك على بدء مشروعك الخاص خطوة بخطوة.',
    siteName: SITE_NAME,
    type: 'website',
    locale: 'ar_AR',
    images: DEFAULT_OG_IMAGES,
  },
  twitter: {
    card: 'summary_large_image',
    images: DEFAULT_OG_IMAGES,
  },
};

// أيقونة التبويب: الشعار المرفوع من لوحة المدير، وإلا شعار الموقع
export async function generateMetadata(): Promise<Metadata> {
  const { header } = await getSiteContent();
  const logo = header.brandImage || header.brandImageDark || '/images/icons/icon.png';
  return { ...baseMetadata, icons: { icon: logo, shortcut: logo, apple: logo } };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await getSiteContent();
  // ألوان المدير المخصصة (إن وُجدت)
  const themeOverrideCss = buildThemeCss(content.theme);

  return (
    <html dir="rtl" lang="ar" data-design={content.theme?.design === 'classic' ? 'classic' : 'mj'} suppressHydrationWarning>
      <body
        className={`${cairo.variable} ${amiri.variable} min-h-screen bg-page-gradient font-body text-text-primary`}
        suppressHydrationWarning
      >
        {/* يحدد الثيم (فاتح/داكن) قبل أول رسم للصفحة لتفادي وميض الألوان */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var stored = localStorage.getItem('theme');
                  var isDark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (isDark) document.documentElement.classList.add('dark');
                } catch (e) {}
              })();
            `,
          }}
        />
        {/* رابط تخطّي للوصول السريع للمحتوى (يظهر عند التنقل بلوحة المفاتيح) */}
        <a href="#main-content" className="skip-link">
          انتقل إلى المحتوى الرئيسي
        </a>
        <OffscreenAnimationPause />
        {/* Meta Pixel Code */}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '1308696591013147');
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=1308696591013147&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        {/* End Meta Pixel Code */}
        {themeOverrideCss && (
          <style
            id="theme-override"
            dangerouslySetInnerHTML={{ __html: themeOverrideCss }}
            suppressHydrationWarning
          />
        )}
        <ToastProvider>
          <Providers>
            <PromoProvider promo={content.promo} promoIntl={content.promoIntl}>
            <OccasionProvider occasion={content.occasion}>
            <PromoBar />
            <HeaderClient brandImage={content.header.brandImage} brandImageDark={content.header.brandImageDark} />
            <main id="main-content" tabIndex={-1} className="min-h-[100dvh] pt-[calc(72px+var(--promo-h,0px))] md:pt-[calc(80px+var(--promo-h,0px))]">{children}</main>
            <HideOnChat>
              <FooterClient />
              <WhatsAppFloatButton
                phoneNumber={WHATSAPP_NUMBER}
                message="مرحباً، أود الاستفسار عن الخدمات المتاحة"
              />
            </HideOnChat>
            <QuranAyahWidget quranWidget={content.quranWidget} hadithWidget={content.hadithWidget} />
            <LoginModal />
            <OccasionHeaderDecor />
            <OccasionAmbient />
            </OccasionProvider>
            </PromoProvider>
          </Providers>
        </ToastProvider>
      </body>
    </html>
  );
}
