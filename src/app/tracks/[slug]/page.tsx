import type { Metadata } from 'next';
import type React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Clock, Flag, Layers, PlayCircle, Route, Sparkles } from 'lucide-react';
import { getPublishedTracks, getTrackBySlug } from '@/actions/tracks';
import { getCourses } from '@/lib/mock-data';
import { CatalogCourseCard } from '@/components/features/CatalogCourseCard';
import { TrackCard } from '@/components/features/TrackCard';
import { TrackPrice } from '@/components/features/TrackPrice';
import { DEFAULT_OG_IMAGES } from '@/lib/constants';
import { coursesLabel, discountDaysLeft, formatMinutes } from '@/lib/track-utils';
import '@/components/features/catalog.css';
import '@/components/features/tracks.css';

export const revalidate = 300;

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const track = await getTrackBySlug(params.slug);
  if (!track) return { title: 'المسار غير موجود' };
  return {
    title: track.title,
    description: track.description || `مسار ${track.title} — دورات مرتبة بالتسلسل الصحيح.`,
    openGraph: {
      images: track.image ? [track.image] : DEFAULT_OG_IMAGES,
      title: `${track.title} | أبو سفيان`,
      description: track.description,
    },
  };
}

export default async function TrackDetailPage({ params }: Props) {
  const track = await getTrackBySlug(params.slug);
  if (!track) notFound();

  // ترتيب الدورات كما حدده المدير؛ الدورات المحذوفة تُتجاهل
  const [all, allTracks] = await Promise.all([getCourses(), getPublishedTracks()]);
  const bySlug = new Map(all.map((c) => [c.slug, c]));
  const courses = track.courseSlugs.map((s) => bySlug.get(s)).filter((c): c is NonNullable<typeof c> => !!c);
  const otherTracks = allTracks.filter((t) => t.slug !== track.slug).slice(0, 3);

  const firstCourse = courses[0];
  const daysLeft = track.discountActive ? discountDaysLeft(track.discountEndsAt) : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: track.title,
    description: track.description || undefined,
    numberOfItems: courses.length,
    itemListElement: courses.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.title,
      url: `/courses/${c.slug}`,
    })),
  };

  return (
    <main className="section py-8">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <div className="container">
        <Link href="/tracks" className="cat-btn cat-btn-ghost">
          <ArrowRight size={16} aria-hidden="true" />
          كل المسارات
        </Link>

        {/* ── الهيرو: النص + بطاقة السعر ── */}
        <header className="trk-hero">
          <div className="trk-hero-text">
            <span className="kicker">{track.isFeatured ? '⭐ مسار مميّز' : 'مسار تعلّم'}</span>
            <h1 className="cat-h1">{track.title}</h1>
            {track.description && <p className="cat-lead">{track.description}</p>}

            <ul className="trk-meta">
              <li className="trk-chip">
                <Layers aria-hidden="true" />
                {coursesLabel(courses.length)} بالترتيب
              </li>
              {track.totalLessons > 0 && (
                <li className="trk-chip">
                  <PlayCircle aria-hidden="true" />
                  {track.totalLessons.toLocaleString('ar-EG')} درسًا
                </li>
              )}
              {track.totalMinutes > 0 && (
                <li className="trk-chip">
                  <Clock aria-hidden="true" />
                  {formatMinutes(track.totalMinutes)} من المحتوى
                </li>
              )}
              {track.level && (
                <li className="trk-chip">
                  <Sparkles aria-hidden="true" />
                  {track.level}
                </li>
              )}
            </ul>

            {firstCourse && (
              <div className="cat-ctas">
                <Link href={`/courses/${firstCourse.slug}`} className="cat-btn cat-btn-primary">
                  ابدأ من الدورة الأولى
                  <ArrowLeft size={18} aria-hidden="true" />
                </Link>
                <a href="#track-courses" className="cat-btn cat-btn-ghost">
                  شاهد الدورات
                </a>
              </div>
            )}
          </div>

          <aside className="trk-aside" aria-label="ملخص المسار">
            <div className="trk-cover" style={track.image ? ({ ['--trk-bg' as string]: `url("${track.image}")` } as React.CSSProperties) : undefined}>
              {track.image ? (
                <Image src={track.image} alt={track.title} fill priority unoptimized sizes="(max-width: 900px) 100vw, 40vw" />
              ) : (
                <span className="trk-cover-empty" aria-hidden="true">
                  <Route size={56} />
                </span>
              )}
            </div>
            <div className="trk-aside-body">
              <TrackPrice
                price={track.price}
                finalPrice={track.finalPrice}
                priceUSD={track.priceUSD}
                finalPriceUSD={track.finalPriceUSD}
                discountActive={track.discountActive}
                discountPercent={track.discountPercent}
                separateValue={track.coursesValue}
                separateValueUSD={track.coursesValueUSD}
                size="lg"
              />
              {daysLeft !== null && daysLeft <= 30 && (
                <p className="trk-timer">ينتهي الخصم خلال {daysLeft === 1 ? 'يوم واحد' : `${daysLeft.toLocaleString('ar-EG')} يومًا`}</p>
              )}
              {firstCourse ? (
                <Link href={`/courses/${firstCourse.slug}`} className="cat-btn cat-btn-primary">
                  ابدأ المسار الآن
                  <ArrowLeft size={18} aria-hidden="true" />
                </Link>
              ) : (
                <p className="trk-aside-note">ستظهر الدورات هنا فور إضافتها.</p>
              )}
              <p className="trk-aside-note">ابدأ من الدورة الأولى وتابع بالترتيب لتصل إلى هدفك بخطوات واضحة.</p>
            </div>
          </aside>
        </header>

        {/* ── ماذا ستتعلّم ── */}
        {track.outcomes.length > 0 && (
          <section className="tr-outcomes" aria-labelledby="tr-outcomes-title">
            <h2 id="tr-outcomes-title">ماذا ستتعلّم في هذا المسار؟</h2>
            <ul>
              {track.outcomes.map((o) => (
                <li key={o}>
                  <Check aria-hidden="true" />
                  {o}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── خريطة المسار ── */}
        {courses.length > 1 && (
          <nav className="trk-roadmap" aria-labelledby="trk-roadmap-title">
            <h2 id="trk-roadmap-title">خريطة المسار</h2>
            <ol>
              {courses.map((c, i) => (
                <li key={c._id}>
                  <span className="trk-dot" aria-hidden="true">
                    {(i + 1).toLocaleString('ar-EG')}
                  </span>
                  <a href={`#step-${i + 1}`}>{c.title}</a>
                </li>
              ))}
              <li className="is-end">
                <span className="trk-dot" aria-hidden="true">
                  <Flag />
                </span>
                <span className="trk-stop-label">نهاية المسار</span>
              </li>
            </ol>
          </nav>
        )}

        {/* ── دورات المسار بالترتيب ── */}
        <section id="track-courses" aria-label="دورات المسار" className="trk-step-anchor">
          {courses.length > 0 ? (
            <div className="cc-grid">
              {courses.map((course, i) => (
                <div key={course._id} id={`step-${i + 1}`} className="tr-step trk-step-anchor">
                  <span className="tr-step-label">
                    <i>{(i + 1).toLocaleString('ar-EG')}</i>
                    الخطوة {(i + 1).toLocaleString('ar-EG')}
                  </span>
                  <CatalogCourseCard course={course} />
                </div>
              ))}
            </div>
          ) : (
            <div className="cat-empty">
              <h3>لم تُضف دورات لهذا المسار بعد</h3>
              <p>سيظهر هنا ترتيب الدورات فور إضافتها من لوحة التحكم.</p>
            </div>
          )}
        </section>

        {/* ── مسارات أخرى ── */}
        {otherTracks.length > 0 && (
          <section aria-labelledby="trk-more-title" style={{ marginTop: '3rem' }}>
            <div className="cat-head">
              <span className="kicker">مسارات أخرى</span>
              <h2 id="trk-more-title" className="cat-h2">
                قد يهمّك أيضًا
              </h2>
            </div>
            <div className="trk-grid">
              {otherTracks.map((t) => (
                <TrackCard key={t.slug} track={t} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
