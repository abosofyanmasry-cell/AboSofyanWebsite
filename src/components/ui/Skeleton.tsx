import React from 'react';
import { cn } from '@/lib/utils';

// ── Types ──

export type SkeletonVariant = 'text' | 'circular' | 'rectangular' | 'card';

export interface SkeletonProps {
  /** Skeleton shape variant */
  variant?: SkeletonVariant;
  /** Custom width (defaults per variant) */
  width?: string | number;
  /** Custom height (defaults per variant) */
  height?: string | number;
  /** Number of skeleton items to render */
  count?: number;
  /** Additional className */
  className?: string;
}

// ── Default Sizes ──

const defaultStyles: Record<SkeletonVariant, { width: string; height: string; rounded: string }> = {
  text: { width: '100%', height: '16px', rounded: 'rounded-sm' },
  circular: { width: '48px', height: '48px', rounded: 'rounded-full' },
  rectangular: { width: '100%', height: '200px', rounded: 'rounded-md' },
  card: { width: '100%', height: '320px', rounded: 'rounded-lg' },
};

// ── Component ──

function Skeleton({ variant = 'text', width, height, count = 1, className }: SkeletonProps) {
  const defaults = defaultStyles[variant];

  const skeletonClass = cn(
    'bg-[var(--color-bg-secondary)]',
    defaults.rounded,
    className
  );

  const skeletonStyle: React.CSSProperties = {
    width: width || defaults.width,
    height: height || defaults.height,
  };

  const items = Array.from({ length: count });

  return (
    <>
      {items.map((_, index) => (
        <div key={index} className={skeletonClass} style={skeletonStyle} aria-hidden="true" />
      ))}
    </>
  );
}

export { Skeleton };
