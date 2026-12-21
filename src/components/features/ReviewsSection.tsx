'use client';

import { Star } from 'lucide-react';
import { RatingStars, Button } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import type { Review } from '@/types';

export interface ReviewsSectionProps {
  reviews: Review[];
  averageRating: number;
  totalReviews: number;
  onLoadMore?: () => void;
  hasMore?: boolean;
}

function ReviewsSection({ reviews, averageRating, totalReviews, onLoadMore, hasMore }: ReviewsSectionProps) {
  const list = reviews ?? [];
  const dist = [5, 4, 3, 2, 1].map((star) => {
    const count = list.filter((r) => Math.round(r.rating) === star).length;
    return { star, count, pct: list.length ? Math.round((count / list.length) * 100) : 0 };
  });

  return (
    <div className="space-y-6">
      {/* ملخص التقييم */}
      <div className="panel !p-5 md:!p-7 grid gap-6 md:grid-cols-[auto_1fr] items-center">
        <div className="text-center md:px-6">
          <p className="text-6xl font-black text-gradient-accent leading-none">{averageRating.toFixed(1)}</p>
          <div className="mt-3 flex justify-center">
            <RatingStars rating={averageRating} size="lg" showCount={false} />
          </div>
          <p className="text-sm text-text-muted mt-2">{totalReviews} تقييم</p>
        </div>

        <ul className="space-y-2">
          {dist.map((d) => (
            <li key={d.star} className="flex items-center gap-3 text-sm">
              <span className="flex w-8 items-center gap-1 font-semibold text-text-secondary tabular-nums">
                {d.star}
                <Star size={13} className="fill-accent text-accent" />
              </span>
              <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-glass-white-8">
                <span
                  className="block h-full rounded-full bg-gradient-to-l from-accent-500 to-accent-300 transition-all duration-700"
                  style={{ width: `${d.pct}%` }}
                />
              </span>
              <span className="w-10 text-left text-xs text-text-muted tabular-nums">{d.pct}%</span>
            </li>
          ))}
        </ul>
      </div>

      {list.length === 0 ? (
        <div className="panel text-center">
          <p className="text-text-secondary">لا توجد تقييمات بعد. كن أول من يقيم!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {list.map((review) => (
            <article key={review._id} className="surface-card p-5 min-w-0">
              <div className="flex items-center gap-3">
                <span className="rv-avatar !h-11 !w-11 !text-base">{review.name?.trim().charAt(0) || '★'}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-text-primary">{review.name}</p>
                  <p className="text-xs text-text-muted">{formatDate(new Date(review.createdAt))}</p>
                </div>
                <RatingStars rating={review.rating} size="sm" showCount={false} />
              </div>
              <p className="mt-4 text-sm leading-loose text-text-secondary break-words [overflow-wrap:anywhere]">{review.text}</p>
            </article>
          ))}
        </div>
      )}

      {hasMore && onLoadMore && (
        <Button variant="secondary" className="w-full" onClick={onLoadMore}>
          عرض المزيد
        </Button>
      )}
    </div>
  );
}

export { ReviewsSection };
