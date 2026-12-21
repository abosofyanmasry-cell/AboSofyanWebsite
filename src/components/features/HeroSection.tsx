'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Button, Skeleton, ImageWithFallback } from '@/components/ui';
import { Award, Users, ArrowLeft, Star, ChevronDown } from 'lucide-react';
import { OccasionHeroDecor, OccasionGreeting } from '@/components/occasion/OccasionDecor';

export interface HeroSectionProps {
  topBadge?: string;
  headline: string;
  gradientWords?: string[];
  accentLine?: string;
  subheadline: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  primaryImage: { src: string; alt: string };
  secondaryImage?: { src: string; alt: string };
  socialProof?: { count: string; label: string; avatars: string[] };
  isLoading?: boolean;
  /** تلوين كل كلمة من العنوان بلون مختلف (ثيم مجتهد وأميرة) */
  colorfulHeadline?: boolean;
  /** ختم دوّار «خبير براندات الملابس» فوق الصورة (ثيم مجتهد وأميرة) */
  stamp?: boolean;
}

function HeroSection({
  topBadge,
  headline,
  gradientWords,
  accentLine,
  subheadline,
  primaryCta,
  secondaryCta,
  primaryImage,
  // secondaryImage is accepted for backward compatibility but no longer rendered
  socialProof,
  isLoading = false,
  colorfulHeadline = false,
  stamp = false,
}: HeroSectionProps) {
  const highlightHeadline = () => {
    // الثيم الجديد: كل كلمة بلون ستيكر مختلف (بنفسجي / وردي / أصفر بإطار / ليلكي) مثل موقع مجتهد وأميرة
    if (colorfulHeadline && (!gradientWords || gradientWords.length === 0)) {
      const parts = headline.split(' ').filter(Boolean);
      return parts.map((word, i) => (
        <span key={i} className={`hw hw-${i % 4}`}>
          {word}
          {i < parts.length - 1 ? ' ' : ''}
        </span>
      ));
    }

    if (!gradientWords || gradientWords.length === 0) {
      return <span>{headline}</span>;
    }

    const words = headline.split(' ');
    return words.map((word, i) => {
      const clean = word.replace(/[^\w\s\u0600-\u06FF]/g, '');
      const isGradient = gradientWords.some((gw) => gw === clean);
      return (
        <span key={i} className={cn(isGradient && 'text-gradient-accent')}>
          {word}
          {i < words.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  if (isLoading) {
    return (
      <section className="relative w-full min-h-[70vh] flex items-center overflow-hidden">
        <div className="container flex flex-col md:flex-row items-center gap-12 py-16">
          <div className="flex-1 space-y-6">
            <Skeleton variant="rectangular" className="h-12 w-3/4" />
            <Skeleton variant="rectangular" className="h-12 w-1/2" />
            <Skeleton variant="rectangular" className="h-6 w-full" />
            <Skeleton variant="rectangular" className="h-6 w-5/6" />
            <div className="flex gap-4">
              <Skeleton variant="rectangular" className="h-12 w-32 rounded-[var(--radius-md)]" />
              <Skeleton variant="rectangular" className="h-12 w-32 rounded-[var(--radius-md)]" />
            </div>
          </div>
          <div className="flex-1">
            <Skeleton variant="rectangular" className="w-full max-w-md aspect-[4/3] rounded-[var(--radius-lg)]" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full min-h-[82vh] flex items-center overflow-hidden">
      {/* ── خلفية: شبكة نقاط + توهجات ملوّنة ── */}
      <div
        className="absolute inset-0 pointer-events-none bg-dots opacity-70"
        style={{
          maskImage: 'linear-gradient(to bottom, black 35%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 35%, transparent)',
        }}
      />
      <OccasionHeroDecor />
      <div className="animate-blob absolute top-1/4 -right-40 w-[620px] h-[620px] rounded-full bg-accent/15 blur-[130px] pointer-events-none" />
      <div className="animate-blob-slow absolute -bottom-32 -left-32 w-[520px] h-[520px] rounded-full bg-navy-500/15 blur-[110px] pointer-events-none" />
      <div className="absolute top-10 left-1/3 w-64 h-64 rounded-full bg-accent-300/10 blur-[90px] pointer-events-none" />

      <div className="container grid grid-cols-1 md:grid-cols-2 items-center gap-12 md:gap-16 py-16 md:py-24 relative z-10">
        {/* ── النص ── */}
        <div className="text-center md:text-right animate-drift-up">
          <OccasionGreeting />
          {topBadge && (
            <div className="kicker mb-7 !px-5 !py-2 !text-sm md:!text-base">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-500 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent-500" />
              </span>
              {topBadge}
            </div>
          )}

          <h1 className="text-4xl md:text-5xl lg:text-[3.75rem] font-black text-text-primary leading-[1.2] tracking-tight">
            {highlightHeadline()}
          </h1>

          {accentLine && (
            <p className="text-2xl md:text-3xl lg:text-4xl font-extrabold mt-4 leading-snug text-gradient-accent">
              {accentLine}
            </p>
          )}

          <p className="text-base md:text-lg text-text-secondary mt-6 leading-loose max-w-xl mx-auto md:mx-0">
            {subheadline}
          </p>

          <div className="flex flex-wrap gap-4 mt-9 justify-center md:justify-start">
            <Link href={primaryCta.href} className="group">
              <Button
                size="lg"
                icon={<ArrowLeft className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1.5" />}
              >
                {primaryCta.label}
              </Button>
            </Link>
            {secondaryCta && secondaryCta.label && (
              <Link href={secondaryCta.href}>
                <Button variant="outline" size="lg">
                  {secondaryCta.label}
                </Button>
              </Link>
            )}
          </div>

          {socialProof && (
            <div className="flex items-center gap-3 mt-9 justify-center md:justify-start">
              <div className="flex items-center">
                {socialProof.avatars.map((src, i) => (
                  <div
                    key={i}
                    className={cn(
                      'w-10 h-10 rounded-full border-2 border-bg overflow-hidden transition-transform duration-300 hover:-translate-y-1 hover:z-10',
                      i !== 0 && '-mr-3'
                    )}
                  >
                    <ImageWithFallback src={src} alt="" width={40} height={40} className="object-cover w-full h-full" />
                  </div>
                ))}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-text-primary">{socialProof.count}</span>
                <span className="text-xs text-text-muted">{socialProof.label}</span>
              </div>
            </div>
          )}
        </div>

        {/* ── الصورة ── */}
        <div className="flex items-center justify-center">
          <div className="group relative w-full max-w-md aspect-[4/3] md:aspect-[5/4]">
            {/* حلقة متدرجة دوّارة */}
            <div className="animate-spin-slow absolute -inset-3 rounded-[calc(var(--radius-xl)+0.75rem)] opacity-60 blur-[2px] [background:conic-gradient(from_0deg,var(--color-orange-500),transparent_30%,var(--color-navy-400),transparent_65%,var(--color-orange-300))]" />
            {/* إطار مائل */}
            <div className="absolute inset-0 rotate-3 rounded-[var(--radius-xl)] bg-gradient-to-br from-accent-500/45 to-navy-500/35 transition-transform duration-700 group-hover:rotate-6" />
            {/* ختم دوّار (الثيم الجديد فقط) */}
            {stamp && (
              <svg className="mj-stamp" viewBox="0 0 120 120" aria-hidden="true">
                <defs>
                  <path id="mj-stamp-circle" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
                </defs>
                <circle cx="60" cy="60" r="57" className="mj-stamp-bg" />
                <g className="mj-stamp-spin">
                  <text className="mj-stamp-text">
                    <textPath href="#mj-stamp-circle" startOffset="50%">
                      خبير براندات الملابس • من الفكرة للمبيعات •
                    </textPath>
                  </text>
                </g>
                <path className="mj-stamp-star" d="M60 38c1.8 12 7 17.2 19 19-12 1.8-17.2 7-19 19-1.8-12-7-17.2-19-19 12-1.8 17.2-7 19-19Z" />
              </svg>
            )}
            {/* نقاط تزيينية */}
            <div
              className="absolute -left-7 -bottom-7 h-28 w-28 opacity-50 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(var(--color-orange-500) 1.6px, transparent 1.6px)',
                backgroundSize: '14px 14px',
              }}
            />

            {/* الصورة الرئيسية */}
            <div className="relative w-full h-full rounded-[var(--radius-xl)] overflow-hidden border-2 border-white/40 bg-glass-subtle z-10 shadow-2xl">
              <ImageWithFallback
                src={primaryImage.src}
                alt={primaryImage.alt}
                fill
                className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* بطاقة الخبرة (عائمة) */}
            <div className="animate-float absolute -left-4 md:-left-9 bottom-8 z-20 bg-[var(--color-surface-glass)]/95 backdrop-blur-xl rounded-[var(--radius-md)] px-4 py-3 border border-glass-white-15 shadow-xl flex items-center gap-3 transition-transform duration-300 hover:scale-105">
              <span className="icon-tile !text-white h-11 w-11 !bg-gradient-to-br from-accent-500 to-accent-600 !shadow-none">
                <Award className="w-5 h-5 shrink-0" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-extrabold text-accent-600">خبرة ٨ سنوات</span>
                <span className="text-xs text-text-muted">في الملابس وبناء البراندات</span>
              </div>
            </div>

            {/* بطاقة العملاء (عائمة) */}
            <div className="animate-float-slow absolute -right-3 md:-right-8 top-6 z-20 flex items-center gap-3 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-500 to-accent-600 px-4 py-3 text-white shadow-xl transition-transform duration-300 hover:scale-105">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                <Users className="w-5 h-5" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-extrabold">عملاء سعداء</span>
                <span className="text-xs text-white/85">في مجال الملابس</span>
              </div>
            </div>

            {/* تقييم (عائم) */}
            <div className="animate-float absolute right-6 -bottom-5 z-20 hidden md:flex items-center gap-1.5 rounded-full bg-[var(--color-surface-glass)]/95 px-4 py-2 border border-glass-white-15 shadow-lg backdrop-blur-xl">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-[var(--gold)] text-[var(--gold)]" />
              ))}
              <span className="text-xs font-bold text-text-primary mr-1">٩٨٪</span>
            </div>
          </div>
        </div>
      </div>

      {/* مؤشر التمرير */}
      <a
        href="#after-hero"
        aria-label="انزل لأسفل"
        className="absolute bottom-5 left-1/2 z-10 hidden -translate-x-1/2 md:flex h-10 w-10 items-center justify-center rounded-full border border-accent-500/40 text-accent-600 transition-all hover:bg-accent-500 hover:text-white animate-pulse-ring"
      >
        <ChevronDown className="h-5 w-5 animate-bounce" />
      </a>
    </section>
  );
}

export { HeroSection };
