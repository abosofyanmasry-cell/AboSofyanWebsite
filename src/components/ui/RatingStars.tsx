import React from 'react';
import { cn } from '@/lib/utils';
import { Star } from 'lucide-react';

// ── Types ──

export type RatingStarSize = 'sm' | 'md' | 'lg';

export interface RatingStarsProps {
  /** Rating value (0-5, supports decimals) */
  rating: number;
  /** Number of reviews to display */
  reviewCount?: number;
  /** Star size */
  size?: RatingStarSize;
  /** Show numeric rating and review count */
  showCount?: boolean;
  /** Additional className */
  className?: string;
}

// ── Size Map ──

const sizeMap: Record<RatingStarSize, number> = {
  sm: 14,
  md: 16,
  lg: 20,
};

const gapMap: Record<RatingStarSize, string> = {
  sm: 'gap-0.5',
  md: 'gap-1',
  lg: 'gap-1.5',
};

// ── Component ──

function RatingStars({
  rating,
  reviewCount,
  size = 'md',
  showCount = true,
  className,
}: RatingStarsProps) {
  const starSize = sizeMap[size];
  // Calculate full, half, and empty stars
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating - fullStars >= 0.25;
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

  return (
    <div
      className={cn('inline-flex items-center', gapMap[size], 'rtl:flex-row-reverse', className)}
      dir="ltr" // Stars always render LTR for correct visual order
      aria-label={`التقييم: ${rating.toFixed(1)} من 5`}
    >
      {/* Full stars */}
      {Array.from({ length: fullStars }).map((_, i) => (
        <Star key={`full-${i}`} size={starSize} className="text-accent fill-accent" />
      ))}

      {/* Half star */}
      {hasHalfStar && (
        <span className="relative">
          <Star size={starSize} className="text-glass-white-20 fill-glass-white-20" />
          <span className="absolute inset-0 overflow-hidden" style={{ width: '50%' }}>
            <Star size={starSize} className="text-accent fill-accent" />
          </span>
        </span>
      )}

      {/* Empty stars */}
      {Array.from({ length: emptyStars }).map((_, i) => (
        <Star
          key={`empty-${i}`}
          size={starSize}
          className="text-glass-white-20 fill-glass-white-20"
        />
      ))}

      {/* Numeric display */}
      {showCount && (
        <span className="text-xs text-text-muted mr-1.5 leading-none pt-0.5">
          {rating.toFixed(1)}
          {reviewCount !== undefined && reviewCount > 0 && (
            <> ({reviewCount.toLocaleString('ar-EG')})</>
          )}
        </span>
      )}
    </div>
  );
}

export { RatingStars };
