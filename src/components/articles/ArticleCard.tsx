import React from 'react';
import Link from 'next/link';
import { Clock, Newspaper, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatArticleDate } from '@/lib/article-utils';
import type { ArticleListItem } from '@/actions/articles';

export function ArticleCover({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  if (!src) {
    return (
      <div
        className={cn(
          'relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-accent-500 to-accent-700',
          className
        )}
        aria-hidden
      >
        <div className="absolute -left-10 -bottom-12 h-44 w-44 rounded-full bg-white/10" />
        <div className="absolute right-6 top-6 h-16 w-16 rounded-full bg-white/10" />
        <Newspaper className="relative text-white/90" size={44} />
      </div>
    );
  }
  return (
    <div className={cn('relative overflow-hidden bg-bg-secondary', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="art-card-img absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}

export function CategoryPill({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-accent-700 dark:text-accent-300',
        className
      )}
    >
      {children}
    </span>
  );
}

export function ArticleCard({ article }: { article: ArticleListItem }) {
  return (
    <Link
      href={`/articles/${article.slug}`}
      className="group surface-card spotlight flex h-full flex-col overflow-hidden focus-ring"
    >
      <ArticleCover src={article.coverImage} alt={article.title} className="aspect-[16/10] w-full" />
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <CategoryPill className="self-start">{article.category}</CategoryPill>
        <h3 className="mt-3 text-lg font-extrabold leading-snug text-text-primary transition-colors group-hover:text-accent line-clamp-2 md:text-xl">
          {article.title}
        </h3>
        {article.excerpt && (
          <p className="mt-2 text-sm leading-relaxed text-text-secondary line-clamp-3">{article.excerpt}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-text-muted">
          <span className="flex items-center gap-1.5">
            <Clock size={14} />
            {article.readingMinutes} د قراءة
            <span className="mx-1 opacity-40">|</span>
            {formatArticleDate(article.publishedAt)}
          </span>
          <span className="flex items-center gap-1 font-bold text-accent transition-transform group-hover:-translate-x-1">
            اقرأ
            <ArrowLeft size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
