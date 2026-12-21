'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

// ── Types ──

export interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size'
> {
  /** Label text displayed next to the checkbox */
  label?: string;
  /** Error message */
  error?: string;
}

// ── Component ──

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, error, disabled, className, id: externalId, ...props }, ref) => {
    const generatedId = useId();
    const checkboxId = externalId || generatedId;

    return (
      <div className="flex flex-col">
        <div className="flex items-center gap-2.5 rtl:flex-row-reverse">
          {/* Hidden native checkbox (for accessibility) */}
          <input
            ref={ref}
            type="checkbox"
            id={checkboxId}
            disabled={disabled}
            aria-invalid={!!error}
            className="sr-only peer"
            {...props}
          />

          {/* Custom visual checkbox */}
          <label
            htmlFor={checkboxId}
            className={cn(
              // Base square
              'relative inline-flex items-center justify-center',
              'w-5 h-5 rounded-sm',
              'border transition-all duration-150',
              'cursor-pointer',
              // Default state
              'bg-[var(--color-bg-secondary)] border-glass-white-10',
              // Checked state
              'peer-checked:bg-accent peer-checked:border-accent',
              // Focus state
              'peer-focus-visible:ring-[3px] peer-focus-visible:ring-accent/20',
              // Hover state (not checked)
              'hover:bg-glass-white-10 hover:border-glass-white-20',
              // Disabled state
              disabled &&
                'opacity-40 cursor-not-allowed hover:bg-glass-white-6 hover:border-glass-white-10',
              className
            )}
          >
            {/* Check icon (hidden by default, shown when checked) */}
            <Check
              size={14}
              strokeWidth={3}
              className={cn(
                'text-white opacity-0 transition-opacity duration-150',
                'peer-checked:opacity-100'
              )}
              aria-hidden="true"
            />
          </label>

          {/* Label text */}
          {label && (
            <label
              htmlFor={checkboxId}
              className={cn(
                'text-sm text-text-primary cursor-pointer select-none',
                disabled && 'text-text-disabled cursor-not-allowed'
              )}
            >
              {label}
            </label>
          )}
        </div>

        {/* Error message */}
        {error && (
          <p role="alert" className="mt-1.5 text-xs text-error text-right">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Checkbox.displayName = 'Checkbox';

export { Checkbox };
