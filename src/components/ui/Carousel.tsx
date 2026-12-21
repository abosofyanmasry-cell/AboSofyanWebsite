'use client';

import React, { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import type { EmblaOptionsType } from 'embla-carousel';
import Autoplay from 'embla-carousel-autoplay';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// ── Types ──

export interface CarouselProps {
  /** Array of slide content */
  slides: React.ReactNode[];
  /** Embla carousel options */
  options?: EmblaOptionsType;
  /** Show navigation arrows */
  showArrows?: boolean;
  /** Show dot indicators */
  showDots?: boolean;
  /** Enable autoplay (5s interval, pauses on hover/focus) */
  autoplay?: boolean;
  /** Additional className */
  className?: string;
}

// ── Component ──

function Carousel({
  slides,
  options = {},
  showArrows = true,
  showDots = true,
  autoplay = false,
  className,
}: CarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel(
    {
      ...options,
      direction: 'rtl', // Native RTL support for Arabic
      loop: options.loop ?? true,
      align: options.align ?? 'start',
      skipSnaps: false,
    },
    autoplay ? [Autoplay({ delay: 5000, stopOnInteraction: true, stopOnMouseEnter: true })] : []
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setScrollSnaps(emblaApi.scrollSnapList());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index: number) => emblaApi?.scrollTo(index), [emblaApi]);

  if (!slides || slides.length === 0) return null;

  return (
    <div className={cn('relative', className)}>
      {/* Viewport */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex" style={{ scrollSnapType: 'x mandatory' }}>
          {slides.map((slide, index) => (
            <div
              key={index}
              className="flex-[0_0_100%] min-w-0"
              style={{ scrollSnapAlign: 'start' }}
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      {/* Arrows */}
      {showArrows && slides.length > 1 && (
        <>
          {/* Previous (right in RTL) */}
          <button
            type="button"
            onClick={scrollPrev}
            className={cn(
              'absolute top-1/2 -translate-y-1/2 right-2 md:-right-5',
              'inline-flex items-center justify-center',
              'w-10 h-10 rounded-full',
              'bg-[var(--color-surface-glass)] hover:bg-glass-white-20 text-text-primary',
              'shadow-md backdrop-blur-sm',
              'transition-all duration-150',
              'focus-visible:outline-none',
              'z-10'
            )}
            aria-label="السابق"
          >
            <ChevronRight size={20} />
          </button>

          {/* Next (left in RTL) */}
          <button
            type="button"
            onClick={scrollNext}
            className={cn(
              'absolute top-1/2 -translate-y-1/2 left-2 md:-left-5',
              'inline-flex items-center justify-center',
              'w-10 h-10 rounded-full',
              'bg-[var(--color-surface-glass)] hover:bg-glass-white-20 text-text-primary',
              'shadow-md backdrop-blur-sm',
              'transition-all duration-150',
              'focus-visible:outline-none',
              'z-10'
            )}
            aria-label="التالي"
          >
            <ChevronLeft size={20} />
          </button>
        </>
      )}

      {/* Dots */}
      {showDots && scrollSnaps.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4 rtl:flex-row-reverse">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => scrollTo(index)}
              className={cn(
                'h-2 rounded-full transition-all duration-200',
                'border border-glass-white-10 cursor-pointer',
                'focus-visible:outline-none',
                index === selectedIndex
                  ? 'w-6 bg-accent border-accent'
                  : 'w-2 bg-glass-white-20 hover:bg-glass-white-40'
              )}
              aria-label={`الانتقال إلى الشريحة ${index + 1}`}
              aria-current={index === selectedIndex ? 'true' : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export { Carousel };
