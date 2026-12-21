import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronLeft, Clock, Eye } from 'lucide-react';
import { getPublishedArticleBySlug } from '@/actions/articles';
import { extractToc, formatArticleDate } from '@/lib/article-utils';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGES } from '@/lib/constants';
import { ArticleBody } from '@/components/articles/ArticleBody';
import { ArticleCard, ArticleCover, CategoryPill } from '@/components/articles/ArticleCard';
import { ArticleToc } from '@/components/articles/ArticleToc';
import { ReadingProgress } from '@/components/articles/ReadingProgress';
import { ShareButtons } from '@/components/articles/ShareButtons';
import { ViewTracker } from '@/components/articles/ViewTracker';
import { Button } from '@/components/ui';

export const revalidate = 300;

type Props = { params: { slug: string } };

function decodeSlug(slug: string) {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getPublishedArticleBySlug(decodeSlug(params.slug));
  if (!data) return { title: 'المقال غير موجود' };
  const { article } = data;
  const description = article.metaDescription || article.excerpt;
  return {
    title: article.title,
    description,
    alternates: { canonical: `/articles/${article.slug}` },
    openGraph: {
      type: 'article',
      title: `${article.title} | ${SITE_NAME}`,
      description,
      publishedTime: article.publishedAt ?? undefined,
      images: article.coverImage ? [{ url: article.coverImage, alt: article.title }] : DEFAULT_OG_IMAGES,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const slug = decodeSlug(params.slug);
  const data = await getPublishedArticleBySlug(slug);
  if (!data) notFound();

  const { article, related } = data;
  const toc = extractToc(article.content);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.metaDescription || article.excerpt,
    image: article.coverImage || undefined,
    datePublished: article.publishedAt ?? undefined,
    dateModified: article.updatedAt,
    author: { '@type': 'Person', name: article.author },
    publisher: { '@type': 'Organization', name: SITE_NAME },
    mainEntityOfPage: `${SITE_URL}/articles/${article.slug}`,
  };

  return (
    <>
      <ReadingProgress targetId="article-body" />
      <ViewTracker slug={article.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ── رأس المقال ── */}
      <header className="section pb-0">
        <div className="container max-w-4xl">
          <nav aria-label="مسار التصفح" className="mb-6 flex items-center gap-1.5 text-sm text-text-muted">
            <Link href="/" className="hover:text-accent">الرئيسية</Link>
            <ChevronLeft size={14} />
            <Link href="/articles" className="hover:text-accent">المقالات</Link>
            <ChevronLeft size={14} />
            <span className="truncate text-text-secondary">{article.category}</span>
          </nav>

          <CategoryPill>{article.category}</CategoryPill>
          <h1 className="mt-4 text-3xl font-extrabold leading-[1.35] tracking-tight text-text-primary md:text-5xl">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="mt-5 text-lg leading-relaxed text-text-secondary md:text-xl">{article.excerpt}</p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-glass-white-10 py-4 text-sm text-text-muted">
            <span className="flex items-center gap-2.5">
              {article.authorImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={article.authorImage} alt={article.author} className="h-10 w-10 rounded-full border border-glass-white-10 object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-accent-500 to-accent-600 text-sm font-bold text-white">
                  {article.author.charAt(0)}
                </span>
              )}
              <span className="font-bold text-text-primary">{article.author}</span>
            </span>
            <span>{formatArticleDate(article.publishedAt)}</span>
            <span className="flex items-center gap-1.5">
              <Clock size={15} />
              {article.readingMinutes} دقيقة قراءة
            </span>
            {article.views > 0 && (
              <span className="flex items-center gap-1.5">
                <Eye size={15} />
                {article.views.toLocaleString('ar-EG')}
              </span>
            )}
            <span className="mr-auto">
              <ShareButtons title={article.title} />
            </span>
          </div>
        </div>

        {article.coverImage && (
          <div className="container mt-8 max-w-5xl">
            <ArticleCover
              src={article.coverImage}
              alt={article.title}
              className="aspect-[16/8] w-full rounded-[var(--radius-xl)] border border-glass-white-10 shadow-[var(--shadow-card-lg)]"
            />
          </div>
        )}
      </header>

      {/* ── المحتوى + الفهرس ── */}
      <section className="section">
        <div className="container max-w-6xl">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-14">
            <article id="article-body" className="mx-auto w-full max-w-3xl">
              <ArticleBody content={article.content} />

              {article.tags.length > 0 && (
                <div className="mt-12 flex flex-wrap gap-2 border-t border-glass-white-10 pt-6">
                  {article.tags.map((t) => (
                    <span key={t} className="rounded-full bg-glass-white-6 px-3 py-1 text-xs font-bold text-text-secondary">
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              {/* دعوة للإجراء */}
              <div className="admin-hero mt-12 !p-6 md:!p-8">
                <div className="relative z-10 flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-text-primary md:text-2xl">جاهز تبني براندك بخطوات واضحة؟</h2>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-text-secondary md:text-base">
                      كل ما قرأته هنا مشروح عمليًا داخل الدورات، خطوة بخطوة وبأمثلة حقيقية.
                    </p>
                  </div>
                  <Link href="/courses" className="shrink-0">
                    <Button size="lg" icon={<ArrowLeft size={18} />}>
                      شاهد الدورات
                    </Button>
                  </Link>
                </div>
              </div>
            </article>

            <aside className="hidden lg:block">
              <div className="sticky top-[calc(var(--promo-h,0px)+96px)]">
                <ArticleToc items={toc} />
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* ── مقالات ذات صلة ── */}
      {related.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 className="text-2xl font-extrabold text-text-primary md:text-3xl">اقرأ أيضًا</h2>
              <Link href="/articles" className="link-slide text-sm font-bold text-accent">
                كل المقالات
                <ArrowLeft size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((a) => (
                <ArticleCard key={a._id} article={a} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
