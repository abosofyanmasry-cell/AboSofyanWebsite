'use client';

import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

// ── Types ──

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Button style variant */
  variant?: ButtonVariant;
  /** Button size */
  size?: ButtonSize;
  /** Loading state — shows spinner and disables interaction */
  loading?: boolean;
  /** Optional leading icon component */
  icon?: React.ReactNode;
  // TODO: Add asChild/Slot pattern for polymorphic rendering (e.g., rendering as Link)
}

// ── Variant Classes ──

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'btn-shine bg-gradient-to-br from-accent-500 to-accent-600 text-white hover:from-accent-600 hover:to-accent-700 active:scale-[0.97] disabled:bg-none disabled:bg-glass-white-8 disabled:text-text-disabled shadow-sm hover:-translate-y-0.5 hover:shadow-[var(--shadow-accent)] [.admin-shell_&]:!text-white',
  secondary:
    'bg-bg-secondary text-text-primary border border-glass-white-15 hover:bg-glass-white-8 hover:border-glass-white-20 active:bg-glass-white-15 disabled:bg-glass-white-4 disabled:text-text-disabled disabled:border-glass-white-6 backdrop-blur-sm [.admin-shell_&]:!bg-[#4c3a8a] [.admin-shell_&]:!bg-none [.admin-shell_&]:!border-[#2e2744] [.admin-shell_&]:hover:!bg-[#3b2c70] [.admin-shell_&]:!text-white [.admin-shell_&]:disabled:!text-white [.admin-shell_&]:disabled:!opacity-80',
  outline:
    'bg-transparent text-accent-600 border-2 border-accent-500 hover:bg-accent-500 hover:text-white hover:-translate-y-0.5 hover:shadow-[var(--shadow-accent)] active:scale-[0.97] disabled:bg-glass-white-4 disabled:text-text-disabled disabled:border-glass-white-6 [.admin-shell_&]:!bg-[#4c3a8a] [.admin-shell_&]:!bg-none [.admin-shell_&]:!border-[#2e2744] [.admin-shell_&]:hover:!bg-[#3b2c70] [.admin-shell_&]:!text-white [.admin-shell_&]:disabled:!text-white [.admin-shell_&]:disabled:!opacity-80',
  ghost:
    'bg-transparent text-text-secondary hover:bg-glass-white-8 hover:text-text-primary active:bg-glass-white-15 disabled:bg-transparent disabled:text-text-disabled [.admin-shell_&]:dark:!text-white',
  danger:
    'bg-error text-white hover:bg-[#EF4444] active:bg-[#DC2626] disabled:bg-glass-white-8 disabled:text-text-disabled shadow-sm [.admin-shell_&]:!text-white',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
  lg: 'h-12 px-8 text-base gap-2.5',
  icon: 'h-10 w-10 p-0 gap-0',
};

const iconSizeMap: Record<ButtonSize, number> = {
  sm: 14,
  md: 16,
  lg: 20,
  icon: 18,
};

const spinnerSizeMap: Record<ButtonSize, number> = {
  sm: 14,
  md: 16,
  lg: 18,
  icon: 16,
};

// ── Component ──

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      disabled,
      className,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-variant={variant}
        className={cn(
          // Base styles
          'inline-flex items-center justify-center rounded-md font-semibold',
          'transition-all duration-300 ease-out',
          'focus-visible:outline-none',
          'flex-nowrap',
          // Cursor
          isDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
          // Variant + size
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {/* Leading icon (hidden during loading) */}
        {!loading && icon && <span className="inline-flex shrink-0">{icon}</span>}

        {/* Loading spinner */}
        {loading && <Loader2 size={spinnerSizeMap[size]} className="animate-spin shrink-0" />}

        {/* Children / text */}
        {children && <span className="truncate">{children}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
