import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui';
import { ArrowLeft } from 'lucide-react';

export interface ServiceBlockProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  isComingSoon?: boolean;
}

function ServiceBlock({
  icon,
  title,
  description,
  ctaLabel,
  ctaHref,
  isComingSoon = false,
}: ServiceBlockProps) {
  return (
    <div
      className={cn(
        'group relative h-full overflow-hidden p-8',
        isComingSoon
          ? 'rounded-[var(--radius-lg)] border-2 border-dashed border-glass-white-20 bg-[var(--color-bg-secondary)]/60'
          : 'surface-card spotlight'
      )}
    >
      {/* توهج يظهر عند التمرير */}
      {!isComingSoon && (
        <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-accent-500/20 opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
      )}

      {isComingSoon && (
        <Badge variant="warning" size="sm" className="absolute top-4 left-4">
          قريباً
        </Badge>
      )}

      <div
        className={cn(
          'relative mb-6 flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg transition-all duration-500',
          isComingSoon
            ? 'bg-glass-white-15 text-text-muted shadow-none'
            : 'bg-gradient-to-br from-accent-500 to-accent-600 text-white group-hover:rotate-[-8deg] group-hover:scale-110 group-hover:shadow-[var(--shadow-accent)]'
        )}
      >
        {icon}
      </div>

      <p className="relative text-2xl font-extrabold text-text-primary">{title}</p>
      <p className="relative mt-3 text-[0.95rem] leading-loose text-text-secondary">{description}</p>

      {ctaLabel && !isComingSoon && ctaHref && (
        <Link
          href={ctaHref}
          className="link-slide relative mt-6 text-sm font-bold text-accent-600 hover:text-accent-700"
        >
          {ctaLabel}
          <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-2" />
        </Link>
      )}
    </div>
  );
}

export { ServiceBlock };
