import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Reveal } from './Reveal';

export interface CTABannerProps {
  heading: string;
  subheading?: string;
  ctaLabel: string;
  ctaHref: string;
}

function CTABanner({ heading, subheading, ctaLabel, ctaHref }: CTABannerProps) {
  return (
    <Reveal>
      <div className="group relative overflow-hidden rounded-[var(--radius-xl)] bg-gradient-to-br from-accent-500 via-accent-600 to-navy-700 px-6 py-14 text-center shadow-2xl md:px-12 md:py-20">
        {/* نقاط */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.7) 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />
        {/* بقع متحركة */}
        <div className="animate-blob pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-white/25 blur-3xl" />
        <div className="animate-blob-slow pointer-events-none absolute -bottom-20 -left-12 h-80 w-80 rounded-full bg-navy-300/35 blur-3xl" />
        {/* حلقات */}
        <div className="animate-spin-slow pointer-events-none absolute -bottom-28 left-4 h-64 w-64 rounded-full border border-dashed border-white/30 max-md:hidden" />
        <div className="pointer-events-none absolute -bottom-12 left-20 h-32 w-32 rounded-full border border-white/25 max-md:hidden" />
        <div className="animate-spin-slow pointer-events-none absolute -top-24 right-6 h-56 w-56 rounded-full border border-dashed border-white/25 max-md:hidden [animation-direction:reverse]" />

        <div className="relative mx-auto max-w-2xl">
          <span className="animate-float mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-white backdrop-blur-md">
            <Sparkles className="h-8 w-8" />
          </span>

          <h2 className="mb-4 text-3xl font-black leading-tight text-white md:text-5xl">{heading}</h2>

          {subheading && (
            <p className="mb-9 text-base leading-loose text-white/90 md:text-lg">{subheading}</p>
          )}

          <Link
            href={ctaHref}
            className="btn-shine group/btn inline-flex h-14 items-center gap-3 rounded-full bg-white px-10 text-base font-extrabold text-accent-700 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-10px_rgba(0,0,0,0.45)] active:scale-95"
          >
            {ctaLabel}
            <ArrowLeft className="h-5 w-5 transition-transform duration-300 group-hover/btn:-translate-x-2" />
          </Link>
        </div>
      </div>
    </Reveal>
  );
}

export { CTABanner };
