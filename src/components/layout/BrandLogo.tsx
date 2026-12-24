// ============================================================
// BrandLogo — الشعار المرفوع من لوحة المدير، وإلا شعار الموقع (AS)
// ============================================================

/* eslint-disable @next/next/no-img-element */
import React from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  image?: string;
  imageDark?: string;
}

export function BrandLogo({ className, image, imageDark }: BrandLogoProps) {
  const custom = image || imageDark;

  if (custom) {
    const imgClass = 'h-9 w-auto max-w-[170px] object-contain md:h-11';
    return (
      <span className={cn('brand-logo inline-flex items-center', className)}>
        <img src={image || imageDark} alt="أبو سفيان" className={cn(imgClass, 'dark:hidden')} />
        <img src={imageDark || image} alt="أبو سفيان" className={cn(imgClass, 'hidden dark:block')} />
      </span>
    );
  }

  return (
    <span className={cn('brand-logo inline-flex items-center gap-2.5', className)} dir="rtl">
      <img src="/images/icons/favicon.svg" alt="" className="h-9 w-9 shrink-0 md:h-11 md:w-11" />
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
