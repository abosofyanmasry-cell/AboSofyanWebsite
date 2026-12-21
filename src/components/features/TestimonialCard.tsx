import { Card, RatingStars, ImageWithFallback } from '@/components/ui';
import type { Testimonial } from '@/types';

export interface TestimonialCardProps {
  testimonial: Testimonial;
}

function TestimonialCard({ testimonial }: TestimonialCardProps) {
  return (
    <Card className="rounded-[var(--radius-lg)] p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0">
          <ImageWithFallback
            src={testimonial.avatar}
            alt={testimonial.name}
            fill
            className="object-cover"
            sizes="40px"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text-primary truncate">
            {testimonial.name}
          </p>
          {testimonial.source && (
            <p className="text-xs text-text-muted truncate">{testimonial.source}</p>
          )}
        </div>
      </div>

      <RatingStars rating={testimonial.rating} size="sm" showCount={false} className="mb-3" />

      <blockquote className="text-sm text-text-primary leading-relaxed line-clamp-3">
        {testimonial.text}
      </blockquote>
    </Card>
  );
}

export { TestimonialCard };
