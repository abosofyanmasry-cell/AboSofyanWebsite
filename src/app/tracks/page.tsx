import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Award, Layers, Map, Rocket, Route } from 'lucide-react';
import { DEFAULT_OG_IMAGES } from '@/lib/constants';
import { getPublishedTracks } from '@/actions/tracks';
import { TrackCard } from '@/components/features/TrackCard';
import '@/components/features/catalog.css';
import '@/components/features/tracks.css';

export const metadata: Metadata = {
  title: 'المسارات',
  description:
    'مسارات تعلّم منظّمة تجمع الدورات بالترتيب الصحيح، مع تطبيق عملي وشهادة إتمام للمسار كاملًا. اختر هدفك وابدأ من الخطوة الأولى.',
  openGraph: {
    images: DEFAULT_OG_IMAGES,
    title: 'المسارات | أبو سفيان',
    description:
      'مسارات تعلّم منظّمة تجمع الدورات بالترتيب الصحيح، مع تطبيق عملي وشهادة إتمام للمسار كاملًا.',
  },
};

// المسارات تُدار من لوحة المدير (/admin/tracks) وتُجلب من قاعدة البيانات.
// الصفحة تُجدَّد كل 5 دقائق وفورًا عند أي تعديل من اللوحة.
export const revalidate = 300;

const CHECKS = [
  { icon: Route, text: 'دورات مرتّبة بالتسلسل الصحيح' },
  { icon: Layers, text: 'تطبيق عملي على مشروعك أثناء التعلّم' },
  { icon: Award, text: 'شهادة إتمام للمسار كاملًا' },
];

export default async function TracksPage() {
  const TRACKS = await getPublishedTracks();
  const hasTracks = TRACKS.length > 0;
  const totalCourses = new Set(TRACKS.flatMap((t) => t.route.map((c) => c.slug))).size;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'مسارات التعلّم',
    numberOfItems: TRACKS.length,
    itemListElement: TRACKS.map((t, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: t.title,
      url: `/tracks/${encodeURIComponent(t.slug)}`,
    })),
  };

  return (
    <main className="section py-8">
      {hasTracks && (
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
      <div className="container">
        {/* ── الهيرو ── */}
        <header className="cat-hero">
          <div className="cat-hero-text">
            <span className="cat-pill">
              <Route size={16} aria-hidden="true" />
              {hasTracks
                ? `${TRACKS.length.toLocaleString('ar-EG')} ${TRACKS.length === 1 ? 'مسار' : 'مسارات'} · ${totalCourses.toLocaleString('ar-EG')} دورة بالترتيب`
                : 'مسارات التعلّم · قريبًا'}
            </span>
            <h1 className="cat-h1">
              مسارات <mark>التعلّم</mark> خطوة بخطوة
            </h1>
            <p className="cat-lead">
              اختر هدفك وتعلّم بالترتيب الصحيح: كل مسار يجمع مجموعة دورات مرتبة بعناية، مع مشاريع عملية تنقلك من الفكرة إلى
              براند ملابس حقيقي.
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
              <Link href="/courses" className="cat-btn cat-btn-primary">
                تصفح الدورات المتاحة
                <ArrowLeft size={18} aria-hidden="true" />
              </Link>
              {hasTracks && (
                <a href="#tracks" className="cat-btn cat-btn-ghost">
                  اكتشف المسارات
                </a>
              )}
            </div>
          </div>

          <div className="cat-hero-art">
            <Image
              src="/images/tracks/tracks-hero.webp"
              alt="طريق متوهّج يربط جزرًا عائمة: متجر، ثم ملابس، ثم تطبيق، ثم صاروخ وكأس نجاح"
              width={1536}
              height={1024}
              priority
              sizes="(max-width: 900px) 92vw, 560px"
              className="cat-hero-img"
            />
          </div>
        </header>

        {/* ── قسم المسارات ── */}
        <section id="tracks" aria-labelledby="tracks-title" style={{ scrollMarginTop: '6rem' }}>
          <div className="cat-head">
            <span className="kicker">المسارات</span>
            <h2 id="tracks-title" className="cat-h2">
              اختر مسارك وابدأ اليوم
            </h2>
            <p className="cat-sub">كل مسار مجموعة دورات مرتبة بعناية، مع مشاريع عملية وشهادة إتمام.</p>
          </div>

          {hasTracks ? (
            <div className="trk-grid">
              {TRACKS.map((t, i) => (
                <TrackCard key={t.slug} track={t} wide={i === 0 && t.isFeatured} priority={i === 0} />
              ))}
            </div>
          ) : (
            <div className="cat-empty">
              <span className="cat-empty-ic">
                <Map className="h-8 w-8" aria-hidden="true" />
              </span>
              <h3>المسارات قيد التجهيز</h3>
              <p>
                نعمل على ترتيب الدورات في مسارات واضحة من البداية حتى الاحتراف. سيظهر أول مسار هنا قريبًا، وفي الأثناء يمكنك
                البدء بأي دورة من المكتبة.
              </p>
              <div className="cat-ctas" style={{ justifyContent: 'center' }}>
                <Link href="/courses" className="cat-btn cat-btn-primary">
                  تصفح الدورات
                  <ArrowLeft size={18} aria-hidden="true" />
                </Link>
                <Link href="/contact" className="cat-btn cat-btn-ghost">
                  <Rocket size={18} aria-hidden="true" />
                  اقترح مسارًا
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* ── لست متأكدًا أي مسار يناسبك؟ ── */}
        {hasTracks && (
          <aside className="cat-cta">
            <div>
              <h2>لست متأكدًا أي مسار يناسبك؟</h2>
              <p>أخبرنا بهدفك ومستواك الحالي ونرشّح لك نقطة البداية المناسبة.</p>
            </div>
            <div className="cat-ctas">
              <Link href="/contact" className="cat-btn cat-btn-primary">
                تواصل معنا
                <ArrowLeft size={18} aria-hidden="true" />
              </Link>
              <Link href="/courses" className="cat-btn cat-btn-ghost">
                تصفح الدورات
              </Link>
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}
