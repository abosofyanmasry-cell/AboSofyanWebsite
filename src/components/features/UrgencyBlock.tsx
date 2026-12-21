import React from 'react';
import { cn } from '@/lib/utils';

export interface UrgencyBlockProps {
  totalSpots: number;
  bookedSpots: number;
}

function UrgencyBlock({ totalSpots, bookedSpots }: UrgencyBlockProps) {
  if (!totalSpots || totalSpots <= 0 || isNaN(totalSpots)) return null;

  const isSoldOut = bookedSpots >= totalSpots;
  const percentage = Math.min((bookedSpots / totalSpots) * 100, 100);
  const remaining = totalSpots - bookedSpots;

  return (
    <div className="bg-[var(--color-bg-secondary)] backdrop-blur-xl border border-glass-white-10 rounded-[var(--radius-lg)] p-6">
      <div className="w-full h-2 rounded-full bg-[var(--color-surface-glass)] overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-500',
            isSoldOut ? 'bg-error' : 'bg-accent-400'
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {isSoldOut ? (
        <p className="text-base font-bold text-error mt-3">الحجز مغلق</p>
      ) : (
        <div className="flex justify-between items-center mt-3">
          <p className="text-base font-bold text-text-primary">
            {remaining} مقاعد متبقية فقط
          </p>
          <p className="text-sm text-text-muted">{Math.round(percentage)}% محجوز</p>
        </div>
      )}
    </div>
  );
}

export { UrgencyBlock };
