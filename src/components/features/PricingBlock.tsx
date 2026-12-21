'use client';

import { Card, PriceDisplay } from '@/components/ui';
import { BuyNowButton } from './BuyNowButton';
import type { Course } from '@/types';
import { ShieldCheck } from 'lucide-react';

export interface PricingBlockProps {
  /** الدورة التي يُشترى منها مباشرة (بدون سلة) */
  course: Course;
}

function PricingBlock({ course }: PricingBlockProps) {
  const { price, originalPrice, currency } = course;
  return (
    <Card variant="elevated" className="rounded-[var(--radius-lg)] p-6 sticky top-[calc(96px+var(--promo-h,0px))]">
      <PriceDisplay price={price} originalPrice={originalPrice} currency={currency} size="lg" />

      <BuyNowButton course={course} size="lg" className="w-full mt-6" />

      <div className="flex items-center gap-2 mt-4 text-xs text-text-muted justify-center">
        <ShieldCheck className="w-4 h-4 text-success" />
        <span>دفع آمن ومضمون</span>
      </div>
    </Card>
  );
}

export { PricingBlock };
