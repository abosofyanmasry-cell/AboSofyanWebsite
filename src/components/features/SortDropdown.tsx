'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SortOption {
  value: string;
  label: string;
}

export interface SortDropdownProps {
  options: SortOption[];
  value: string;
  onChange: (value: string) => void;
}

function SortDropdown({ options, value, onChange }: SortDropdownProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-bold text-text-muted">ترتيب:</span>

      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="ترتيب الدورات"
          className={cn(
            'appearance-none cursor-pointer rounded-full border-2 py-2 pl-9 pr-4',
            'border-[var(--mj-line,var(--glass-white-15))] bg-[var(--color-bg-secondary)]',
            'text-sm font-bold text-text-primary',
            'shadow-[0_3px_0_var(--mj-line,transparent)]',
            'transition-all duration-150 hover:-translate-y-0.5',
            'focus:outline-none focus:ring-[3px] focus:ring-accent/30'
          )}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <ChevronDown
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-primary"
        />
      </div>
    </div>
  );
}

export { SortDropdown };
