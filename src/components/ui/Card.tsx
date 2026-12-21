import React from 'react';
import { cn } from '@/lib/utils';

// ── Types ──

export type CardVariant = 'default' | 'interactive' | 'elevated' | 'pricing';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Card style variant */
  variant?: CardVariant;
  /** Render as a different HTML element */
  as?: React.ElementType;
}

// ── Variant Classes ──

const variantClasses: Record<CardVariant, string> = {
  default: 'bg-[var(--color-bg-secondary)] border border-glass-white-10 shadow-card backdrop-blur-lg transition-all duration-300 hover:border-accent-500/30 hover:shadow-card-hov',
  interactive:
    'surface-card cursor-pointer backdrop-blur-lg',
  elevated: 'bg-[var(--color-surface-glass)] border border-glass-white-10 shadow-glass backdrop-blur-lg',
  pricing: 'bg-[var(--color-bg-secondary)] border border-glass-white-10 shadow-card backdrop-blur-lg',
};

// ── Subcomponents ──

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Optional title text */
  title?: string;
  /** Optional description text */
  description?: string;
}

function CardHeader({ className, title, description, children, ...props }: CardHeaderProps) {
  return (
    <div className={cn('px-6 pt-6 pb-0 flex flex-col gap-2', className)} {...props}>
      {title && <h3 className="text-lg font-semibold text-text-primary">{title}</h3>}
      {description && <p className="text-sm text-text-secondary">{description}</p>}
      {children}
    </div>
  );
}

interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Remove top padding when following CardHeader */
  noPadding?: boolean;
}

function CardContent({ className, noPadding = false, children, ...props }: CardContentProps) {
  return (
    <div className={cn(noPadding ? 'px-6' : 'p-6', className)} {...props}>
      {children}
    </div>
  );
}

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Remove bottom padding */
  noPadding?: boolean;
}

function CardFooter({ className, noPadding = false, children, ...props }: CardFooterProps) {
  return (
    <div
      className={cn('flex items-center gap-3', noPadding ? 'px-6 pb-6' : 'p-6 pt-0', className)}
      {...props}
    >
      {children}
    </div>
  );
}

// ── Main Card ──

function Card({
  variant = 'default',
  as: Component = 'div',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <Component
      className={cn(
        // Base
        'rounded-lg',
        // Variant
        variantClasses[variant],
        // Pricing featured variant gets accent border
        variant === 'pricing' &&
          'data-[featured=true]:border-accent data-[featured=true]:shadow-glass',
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

Card.Header = CardHeader;
Card.Content = CardContent;
Card.Footer = CardFooter;

export { Card };
export type { CardHeaderProps, CardContentProps, CardFooterProps };
