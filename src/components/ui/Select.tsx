'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

// ── Types ──

export type SelectSize = 'sm' | 'md' | 'lg';

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  /** Select size */
  size?: SelectSize;
  /** Label text displayed above the select */
  label?: string;
  /** Error message displayed below the select */
  error?: string;
  /** Placeholder option text */
  placeholder?: string;
  /** Select options */
  options: SelectOption[];
}

// ── Size Classes ──

const sizeClasses: Record<SelectSize, string> = {
  sm: 'h-8 text-xs pr-3 pl-8',
  md: 'h-10 text-sm pr-4 pl-9',
  lg: 'h-12 text-base pr-5 pl-10',
};

// ── Component ──

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      size: selectSize = 'md',
      label,
      error,
      placeholder,
      options,
      disabled,
      className,
      id: externalId,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const selectId = externalId || generatedId;

    return (
      <div className="w-full">
        {/* Label */}
        {label && (
          <label
            htmlFor={selectId}
            className={cn(
              'block mb-1.5 text-sm font-medium text-text-secondary text-right',
              disabled && 'text-text-disabled'
            )}
          >
            {label}
          </label>
        )}

        {/* Select wrapper */}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={!!error}
            className={cn(
              // Base
              'w-full rounded-md appearance-none',
              'font-body text-text-primary',
              'transition-all duration-150',
              'focus-visible:outline-none',
              // Size
              sizeClasses[selectSize],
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
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Chevron — positioned left for RTL */}
          <span
            className={cn(
              'absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none',
              'text-text-muted',
              selectSize === 'sm' && 'left-2.5',
              selectSize === 'lg' && 'left-4',
              disabled && 'text-text-disabled'
            )}
          >
            <ChevronDown size={selectSize === 'sm' ? 14 : selectSize === 'lg' ? 20 : 16} />
          </span>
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

Select.displayName = 'Select';

export { Select };
export type { SelectOption };
