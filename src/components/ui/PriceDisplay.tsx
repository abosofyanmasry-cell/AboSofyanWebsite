import React from 'react';
import { cn, formatPrice } from '@/lib/utils';

// ── Types ──

export type PriceDisplaySize = 'sm' | 'md' | 'lg';

export interface PriceDisplayProps {
  /** Current/sale price */
  price: number;
  /** Original price before discount (optional) */
  originalPrice?: number;
  /** Display size */
  size?: PriceDisplaySize;
  /** Show savings badge */
  showSavings?: boolean;
  /** Which currency price/originalPrice are expressed in. Defaults to EGP. */
  currency?: 'EGP' | 'USD';
  /** Additional className */
  className?: string;
}

// ── Size Maps ──

const salePriceClasses: Record<PriceDisplaySize, string> = {
  sm: 'text-base font-bold',
  md: 'text-xl font-bold',
  lg: 'text-3xl font-bold',
};

const originalPriceClasses: Record<PriceDisplaySize, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

const iconSizeMap: Record<PriceDisplaySize, number> = {
  sm: 12,
  md: 14,
  lg: 18,
};

// ── Component ──

function PriceDisplay({
  price,
  originalPrice,
  size = 'md',
  showSavings = true,
  currency = 'EGP',
  className,
}: PriceDisplayProps) {
  const hasDiscount = originalPrice !== undefined && originalPrice > price;
  const savingsPercent = hasDiscount
    ? Math.round(((originalPrice! - price) / originalPrice!) * 100)
    : 0;

  return (
    <div className={cn('flex items-center gap-2 flex-wrap rtl:flex-row-reverse', className)}>
      {/* Sale price */}
      <span className={cn('text-text-primary', salePriceClasses[size])}>
        <span className="text-accent ml-0.5">{formatPrice(price, currency)}</span>
      </span>

      {/* Original price (strikethrough) */}
      {hasDiscount && (
        <span className={cn('text-text-muted line-through', originalPriceClasses[size])}>
          {formatPrice(originalPrice!, currency)}
        </span>
      )}

      {/* Savings badge */}
      {hasDiscount && showSavings && savingsPercent > 0 && (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm text-[11px] font-medium bg-[var(--color-success-bg)] text-success leading-none">
          وفر {savingsPercent}%
        </span>
      )}
    </div>
  );
}

export { PriceDisplay };
