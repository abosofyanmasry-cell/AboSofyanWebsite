import React from 'react';
import { cn } from '@/lib/utils';
import { Reveal } from './Reveal';
import { OccasionOrnament } from '@/components/occasion/OccasionDecor';

export interface SectionHeadProps {
  /** عنوان صغير فوق العنوان الرئيسي */
  kicker?: string;
  title: string;
  description?: string;
  align?: 'center' | 'start';
  className?: string;
}

/** رأس موحّد للأقسام: وسم لامع + عنوان + زخرفة + وصف. */
function SectionHead({ kicker, title, description, align = 'center', className }: SectionHeadProps) {
  const centered = align === 'center';

  return (
    <Reveal className={cn('mb-10 md:mb-14', centered ? 'text-center' : 'text-right', className)}>
      {kicker && (
        <span className="kicker mb-5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-500 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-500" />
          </span>
          {kicker}
        </span>
      )}
      <h2 className="text-3xl md:text-[2.6rem] font-extrabold text-text-primary leading-[1.25] tracking-tight">
        {title}
      </h2>
      <div className={cn('mt-5 flex items-center gap-2', centered && 'justify-center')}>
        <OccasionOrnament />
        <span className="h-1 w-14 rounded-full bg-gradient-to-l from-accent-500 to-accent-300" />
        <span className="h-1 w-3 rounded-full bg-accent-500/50" />
        <span className="h-1 w-1.5 rounded-full bg-accent-500/30" />
        <OccasionOrnament />
      </div>
      {description && (
        <p
          className={cn(
            'mt-5 text-base md:text-lg text-text-secondary leading-relaxed max-w-2xl',
            centered && 'mx-auto'
          )}
        >
          {description}
        </p>
      )}
    </Reveal>
  );
}

export { SectionHead };
