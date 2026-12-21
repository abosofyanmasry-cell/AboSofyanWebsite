'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Newspaper, Search, Sparkles, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Reveal } from '@/components/features/Reveal';
import { Button } from '@/components/ui';
import { ArticleCard, ArticleCover, CategoryPill } from '@/components/articles/ArticleCard';
import { formatArticleDate } from '@/lib/article-utils';
import type { ArticleListItem } from '@/actions/articles';

const PAGE_SIZE = 9;
const ALL = 'الكل';

export function ArticlesClient({ articles }: { articles: ArticleListItem[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    articles.forEach((a) => counts.set(a.category, (counts.get(a.category) ?? 0) + 1));
    return [{ name: ALL, count: articles.length }, ...Array.from(counts, ([name, count]) => ({ name, count }))];
  }, [articles]);

  const filtering = query.trim() !== '' || category !== ALL;
  const featured = !filtering ? articles.find((a) => a.isFeatured) ?? articles[0] : undefined;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (featured && a._id === featured._id) return false;
      if (category !== ALL && a.category !== category) return false;
      if (!q) return true;
      return [a.title, a.excerpt, a.category, ...a.tags].some((s) => s.toLowerCase().includes(q));
    });
  }, [articles, query, category, featured]);

  const shown = results.slice(0, visible);

  if (articles.length === 0) {
    return (
      <div className="panel mx-auto max-w-lg text-center">
        <div className="icon-tile mb-4 h-16 w-16">
          <Newspaper size={28} />
        </div>
        <h2 className="text-xl font-extrabold text-text-primary">المقالات الأولى في الطريق</h2>
        <p className="mt-2 text-text-secondary">نجهّز لك محتوى عمليًا يفيدك في رحلتك. عد إلينا قريبًا.</p>
        <Link href="/courses" className="mt-6 inline-block">
          <Button>تصفح الدورات</Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* ── البحث والتصنيفات ── */}
      <div className="mx-auto mb-10 max-w-3xl">
        <label className="relative block">
          <span className="sr-only">ابحث في المقالات</span>
          <Search size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisible(PAGE_SIZE);
            }}
            placeholder="ابحث بعنوان المقال أو الموضوع..."
            className="w-full rounded-full border border-glass-white-10 bg-[var(--color-bg-secondary)] py-3.5 pl-12 pr-12 text-sm text-text-primary shadow-sm outline-none transition focus:border-accent focus:shadow-[var(--shadow-accent)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-text-muted hover:text-text-primary"
              aria-label="مسح البحث"
            >
              <X size={16} />
            </button>
          )}
        </label>

        {categories.length > 2 && (
          <div className="thin-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2 md:flex-wrap md:justify-center md:overflow-visible">
            {categories.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setCategory(c.name);
                  setVisible(PAGE_SIZE);
                }}
                aria-pressed={category === c.name}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition-all duration-200',
                  category === c.name
                    ? 'border-transparent bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-[var(--shadow-accent)]'
                    : 'border-glass-white-10 bg-[var(--color-bg-secondary)] text-text-secondary hover:border-[var(--accent-line)] hover:text-accent'
                )}
              >
                {c.name}
                <span className={cn('mr-1.5 text-xs', category === c.name ? 'text-white/80' : 'text-text-muted')}>
                  {c.count}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── المقال المميز ── */}
      {featured && (
        <Reveal className="mb-12">
          <Link
            href={`/articles/${featured.slug}`}
            className="group surface-card grid overflow-hidden focus-ring lg:grid-cols-[1.15fr_1fr]"
          >
            <ArticleCover src={featured.coverImage} alt={featured.title} className="aspect-[16/10] w-full lg:aspect-auto lg:min-h-[22rem]" />
            <div className="flex flex-col justify-center p-6 md:p-10">
              <span className="mb-4 inline-flex items-center gap-1.5 self-start rounded-full bg-gradient-to-br from-accent-500 to-accent-600 px-3 py-1 text-xs font-bold text-white">
                <Sparkles size={13} />
                مقال مميز
              </span>
              <CategoryPill className="self-start">{featured.category}</CategoryPill>
              <h2 className="mt-3 text-2xl font-extrabold leading-snug text-text-primary transition-colors group-hover:text-accent md:text-3xl">
                {featured.title}
              </h2>
              {featured.excerpt && (
                <p className="mt-3 leading-relaxed text-text-secondary line-clamp-4">{featured.excerpt}</p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-text-muted">
                <span className="flex items-center gap-2">
                  {featured.authorImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={featured.authorImage} alt="" className="h-7 w-7 rounded-full object-cover" />
                  )}
                  {featured.author}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={14} />
                  {featured.readingMinutes} د قراءة
                </span>
                <span>{formatArticleDate(featured.publishedAt)}</span>
              </div>
              <span className="mt-7 inline-flex items-center gap-2 font-bold text-accent">
                اقرأ المقال
                <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-1.5" />
              </span>
            </div>
          </Link>
        </Reveal>
      )}

      {/* ── الشبكة ── */}
      {shown.length > 0 ? (
        <>
          {filtering && (
            <p className="mb-5 text-sm text-text-muted">
              {results.length} {results.length === 1 ? 'مقال' : 'مقالات'}
            </p>
          )}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((a, i) => (
              <Reveal key={a._id} delay={(i % 3) * 0.08} className="h-full">
                <ArticleCard article={a} />
              </Reveal>
            ))}
          </div>
          {visible < results.length && (
            <div className="mt-10 text-center">
              <Button variant="secondary" size="lg" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                عرض المزيد ({results.length - visible} متبقي)
              </Button>
            </div>
          )}
        </>
      ) : (
        (filtering || !featured) && (
          <div className="panel mx-auto max-w-md text-center">
            <p className="font-bold text-text-primary">لا توجد مقالات مطابقة</p>
            <p className="mt-1 text-sm text-text-secondary">جرّب كلمات مختلفة أو اعرض كل التصنيفات.</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setQuery('');
                setCategory(ALL);
              }}
            >
              إعادة ضبط البحث
            </Button>
          </div>
        )
      )}
    </div>
  );
}
