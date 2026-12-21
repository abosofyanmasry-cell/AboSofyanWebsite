// ============================================================
// BrandLogo — شعار «أبو سفيان» (علامة علّاقة ملابس صفراء + اسم بخط عريض)
// SVG مضمّن (بدون طلب شبكة) ويتبع ألوان الثيم فاتح/داكن تلقائيًا
// ============================================================

import React from 'react';
import { cn } from '@/lib/utils';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('brand-logo inline-flex items-center gap-2.5', className)} dir="rtl">
      <svg
        viewBox="0 0 44 44"
        className="h-8 w-8 shrink-0 md:h-9 md:w-9"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {/* علّاقة */}
        <path
          d="M22 17c0-3.2 4.6-3.6 4.6-8.2C26.6 5.2 21.6 4.2 19.6 7.4"
          stroke="var(--brand-mark, #E9B93B)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M22 17 5.6 28.6c-2.2 1.6-1.2 4.6 1.6 4.6h29.6c2.8 0 3.8-3 1.6-4.6L22 17Z"
          stroke="var(--brand-mark, #E9B93B)"
          strokeWidth="3.6"
          strokeLinejoin="round"
        />
        {/* خيط/غرزة */}
        <path d="M11 29.4h22" stroke="var(--brand-mark, #E9B93B)" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="1 4.2" />
        {/* نقطة (مثل نقطة الـ i في الشعار المرجعي) */}
        <circle cx="35.5" cy="9" r="3.2" fill="var(--brand-dot, #D9839F)" />
      </svg>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="whitespace-nowrap pb-[3px] pt-[4px] text-[1.1rem] font-black leading-[1.55] tracking-tight text-[var(--color-accent-text)] md:text-[1.35rem]">
          أبو سفيان
        </span>
        <span className="-mt-1 hidden whitespace-nowrap text-[10px] font-bold leading-[1.5] tracking-wide text-[var(--color-text-muted)] min-[380px]:block md:text-[11px]">
          براند ملابس
        </span>
      </span>
    </span>
  );
}
