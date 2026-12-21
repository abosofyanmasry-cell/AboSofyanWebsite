'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

// ── Types ──

export type TextareaSize = 'sm' | 'md' | 'lg';

export interface TextareaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'size'
> {
  /** Textarea size */
  size?: TextareaSize;
  /** Label text displayed above the textarea */
  label?: string;
  /** Error message displayed below */
  error?: string;
  /** Helper text displayed below */
  helperText?: string;
}

// ── Size Classes ──

const sizeClasses: Record<TextareaSize, string> = {
  sm: 'px-3 py-2 text-xs',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3.5 text-base',
};

// ── Component ──

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      size: textareaSize = 'md',
      label,
      error,
      helperText,
      disabled,
      className,
      id: externalId,
      rows = 4,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const textareaId = externalId || generatedId;

    return (
      <div className="w-full">
        {/* Label */}
        {label && (
          <label
            htmlFor={textareaId}
            className={cn(
              'block mb-1.5 text-sm font-medium text-text-secondary text-right',
              disabled && 'text-text-disabled'
            )}
          >
            {label}
          </label>
        )}

        <textarea
          ref={ref}
          id={textareaId}
          disabled={disabled}
          aria-invalid={!!error}
          rows={rows}
          aria-describedby={
            error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined
          }
          className={cn(
            // Base
            'w-full rounded-md resize-y',
            'font-body text-text-primary placeholder-text-muted text-right',
            'transition-all duration-150',
            'focus-visible:outline-none',
            // Size
            sizeClasses[textareaSize],
            // States
            disabled
              ? 'bg-[var(--color-bg-secondary)] border-glass-white-6 text-text-disabled cursor-not-allowed'
              : error
                ? 'bg-transparent border-error ring-2 ring-[rgba(248,113,113,0.2)]'
                : 'bg-bg-secondary border-glass-white-15 hover:border-glass-white-20 focus:border-accent focus:ring-[3px] focus:ring-accent/20',
            // Border
            'border',
            className
          )}
          {...props}
        />

        {/* Error message */}
        {error && (
          <p
            id={`${textareaId}-error`}
            role="alert"
            className="mt-1.5 text-xs text-error text-right"
          >
            {error}
          </p>
        )}

        {/* Helper text */}
        {!error && helperText && (
          <p id={`${textareaId}-helper`} className="mt-1.5 text-xs text-text-muted text-right">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea };
