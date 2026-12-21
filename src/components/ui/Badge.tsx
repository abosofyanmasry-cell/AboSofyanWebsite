import React from 'react';
import { cn } from '@/lib/utils';

// ── Types ──

export type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'outline';
export type BadgeSize = 'sm' | 'md' | 'lg';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Badge style variant */
  variant?: BadgeVariant;
  /** Badge size */
  size?: BadgeSize;
}

// ── Variant Classes ──

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-accent text-white',
  success: 'bg-success text-text-inverse',
  warning: 'bg-warning text-text-inverse',
  error: 'bg-error text-white',
  outline: 'bg-transparent text-text-secondary border border-glass-white-10',
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: 'h-5 px-1.5 text-[11px]',
  md: 'h-6 px-2 text-xs',
  lg: 'h-7 px-3 text-[13px]',
};

// ── Component ──

function Badge({ variant = 'default', size = 'md', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        // Base
        'inline-flex items-center justify-center rounded-sm font-medium leading-none',
        'whitespace-nowrap',
        // Variant + size
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export { Badge };
