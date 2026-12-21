'use client';

import { Carousel } from '@/components/ui';
import { TestimonialCard } from './TestimonialCard';
import type { Testimonial } from '@/types';

export interface TestimonialCarouselProps {
  testimonials: Testimonial[];
  autoplay?: boolean;
}

function TestimonialCarousel({ testimonials, autoplay = false }: TestimonialCarouselProps) {
  if (!testimonials || testimonials.length === 0) return null;

  return (
    <div className="max-w-4xl mx-auto">
      <Carousel
        slides={testimonials.map((t) => (
          <div key={t._id} className="mx-2">
            <TestimonialCard testimonial={t} />
          </div>
        ))}
        autoplay={autoplay}
        showArrows
        showDots
      />
    </div>
  );
}

export { TestimonialCarousel };
