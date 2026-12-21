'use client';

import React, { forwardRef, useId } from 'react';
import { cn } from '@/lib/utils';

// ── Types ──

export type InputSize = 'sm' | 'md' | 'lg';
export type InputState = 'default' | 'hover' | 'focus' | 'error' | 'success' | 'disabled';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** Input size */
  size?: InputSize;
  /** Label text displayed above the input */
  label?: string;
  /** Error message displayed below the input */
  error?: string;
  /** Helper text displayed below the input */
  helperText?: string;
  /** Optional leading icon */
  icon?: React.ReactNode;
  /** Marks the field as required */
  required?: boolean;
}

// ── Size Classes ──

const sizeClasses: Record<InputSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-5 text-base',
};

// ── Component ──

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      size: inputSize = 'md',
      label,
      error,
      helperText,
      icon,
      required,
      disabled,
      className,
      id: externalId,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = externalId || generatedId;

    return (
      <div className="w-full">
        {/* Label */}
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'block mb-1.5 text-sm font-medium text-text-secondary text-right',
              disabled && 'text-text-disabled'
            )}
          >
            {label}
            {required && <span className="text-accent mr-1">*</span>}
          </label>
        )}

        {/* Input wrapper */}
        <div className="relative">
          {/* Leading icon */}
          {icon && (
            <span
              className={cn(
                'absolute top-1/2 -translate-y-1/2 right-3',
                'text-text-muted pointer-events-none',
                inputSize === 'sm' && 'right-2.5',
                inputSize === 'lg' && 'right-4',
                disabled && 'text-text-disabled'
              )}
            >
              {icon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={!!error}
            aria-describedby={
              error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
            }
            className={cn(
              // Base
              'w-full rounded-md',
              'font-body text-text-primary placeholder-text-muted',
              'transition-all duration-150',
              'focus-visible:outline-none',
              // Size
              sizeClasses[inputSize],
              // Icon padding
              icon && (inputSize === 'sm' ? 'pr-8' : inputSize === 'lg' ? 'pr-10' : 'pr-9'),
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
        </div>

        {/* Error message */}
        {error && (
          <p id={`${inputId}-error`} role="alert" className="mt-1.5 text-xs text-error text-right">
            {error}
          </p>
        )}

        {/* Helper text (only show if no error) */}
        {!error && helperText && (
          <p id={`${inputId}-helper`} className="mt-1.5 text-xs text-text-muted text-right">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input };
