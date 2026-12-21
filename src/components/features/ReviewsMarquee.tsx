'use client';

import { Quote, Star } from 'lucide-react';
import { RatingStars } from '@/components/ui';
import { cn } from '@/lib/utils';
import { Reveal } from './Reveal';

export interface MarqueeReview {
  _id: string;
  name: string;
  rating: number;
  text: string;
  /** اسم الدورة التي كُتب عنها التقييم (اختياري) */
  courseTitle?: string;
}

export interface ReviewsMarqueeProps {
  reviews: MarqueeReview[];
}

function ReviewCard({ r }: { r: MarqueeReview }) {
  const initial = r.name?.trim().charAt(0) || '★';
  return (
    <figure className="rv-card group">
      <Quote className="rv-quote" aria-hidden />
      <div className="flex items-center gap-3">
        <span className="rv-avatar">{initial}</span>
        <div className="min-w-0">
          <figcaption className="font-bold text-text-primary truncate">{r.name}</figcaption>
          <RatingStars rating={r.rating} size="sm" showCount={false} />
        </div>
      </div>
      <blockquote className="mt-4 text-sm leading-loose text-text-secondary line-clamp-5">{r.text}</blockquote>
      {r.courseTitle && (
        <span className="mt-4 inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-accent-700 dark:text-accent-300 bg-[var(--accent-soft)] border border-[var(--accent-line)]">
          <Star size={12} className="shrink-0 fill-current" />
          <span className="truncate">{r.courseTitle}</span>
        </span>
      )}
    </figure>
  );
}

/** صف متحرك بلا توقف — يتكرر المحتوى مرتين ليكون الدوران سلسًا بلا قفزة */
function Row({ items, dir }: { items: MarqueeReview[]; dir: 'left' | 'right' }) {
  // نضمن عددًا كافيًا من البطاقات ليملأ عرض الشاشة حتى لو كانت التقييمات قليلة
  const base: MarqueeReview[] = [];
  while (base.length < 8 && items.length > 0) base.push(...items);
  const half = base.length ? base : items;

  return (
    <div className="rv-row" dir="ltr">
      <div className={cn('rv-track', dir === 'left' ? 'rv-left' : 'rv-right')}>
        {[0, 1].map((copy) => (
          <div key={copy} className="rv-set" aria-hidden={copy === 1} dir="rtl">
            {half.map((r, i) => (
              <ReviewCard key={`${copy}-${r._id}-${i}`} r={r} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewsMarquee({ reviews }: ReviewsMarqueeProps) {
  if (!reviews || reviews.length === 0) return null;

  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  // صفّان بترتيبين مختلفين ليبدو الشكل غنيًا
  const rowA = reviews.filter((_, i) => i % 2 === 0);
  const rowB = reviews.filter((_, i) => i % 2 === 1);
  const a = rowA.length ? rowA : reviews;
  const b = rowB.length ? rowB : [...reviews].reverse();

  return (
    <section className="section relative overflow-hidden">
      <div className="animate-blob-slow pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-accent-500/10 blur-[100px]" />
      <div className="animate-blob pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-navy-500/10 blur-[100px]" />

      <div className="container relative">
        <Reveal className="mb-10 text-center md:mb-14">
          <span className="kicker mb-5">
            <Star size={14} className="fill-current" /> تقييمات حقيقية
          </span>
          <h2 className="text-3xl font-extrabold leading-[1.25] tracking-tight text-text-primary md:text-[2.6rem]">
            🌟 آراء عملاء سابقين وتجارب حقيقية
          </h2>
          <div className="mt-5 flex items-center justify-center gap-2">
            <span className="h-1 w-14 rounded-full bg-gradient-to-l from-accent-500 to-accent-300" />
            <span className="h-1 w-3 rounded-full bg-accent-500/50" />
            <span className="h-1 w-1.5 rounded-full bg-accent-500/30" />
          </div>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-text-secondary md:text-lg">
            عملائي هم أفضل من يتحدث عن نتائجي.
          </p>

          <div className="mx-auto mt-7 inline-flex items-center gap-4 rounded-full border border-glass-white-10 bg-[var(--color-bg-secondary)] px-6 py-3 shadow-sm">
            <span className="text-3xl font-black text-gradient-accent">{avg.toFixed(1)}</span>
            <span className="flex flex-col items-start leading-tight">
              <RatingStars rating={avg} size="md" showCount={false} />
              <span className="mt-1 text-xs font-semibold text-text-muted">من {reviews.length} تقييم</span>
            </span>
          </div>
        </Reveal>
      </div>

      <div className="relative space-y-5">
        <Row items={a} dir="left" />
        <Row items={b} dir="right" />
      </div>
    </section>
  );
}
