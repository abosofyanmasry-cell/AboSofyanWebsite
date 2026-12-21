import Link from 'next/link';
import { ArrowLeft, BadgeCheck, MessageCircle, Quote } from 'lucide-react';
import { Button } from '@/components/ui';
import { FounderPhoto } from './FounderPhoto';
import { Reveal } from './Reveal';
import { CountUp } from './StatsBar';

export interface AboutHighlight {
  value: string;
  label: string;
}

export interface AboutMiniBioProps {
  imageSrc: string;
  imageAlt: string;
  name: string;
  title: string;
  bio: string;
  ctaLabel: string;
  ctaHref: string;
  /** أرقام سريعة تظهر أسفل النبذة */
  highlights?: AboutHighlight[];
  /** مجالات الخبرة (شارات صغيرة) */
  expertise?: string[];
  /** زر ثانوي (اختياري) */
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
}

function AboutMiniBio({
  imageSrc,
  imageAlt,
  name,
  title,
  bio,
  ctaLabel,
  ctaHref,
  highlights,
  expertise,
  secondaryCtaLabel,
  secondaryCtaHref,
}: AboutMiniBioProps) {
  const paragraphs = bio.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const [lead, ...rest] = paragraphs;

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-glass-white-10 bg-[var(--color-bg-secondary)] shadow-card">
      {/* زخارف الخلفية */}
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />
      <div className="animate-blob pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-accent-500/15 blur-[100px]" />
      <div className="animate-blob-slow pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-navy-500/15 blur-[90px]" />

      <div className="relative grid grid-cols-1 items-center gap-12 p-6 md:grid-cols-12 md:gap-10 md:p-12 lg:gap-14">
        {/* ── الصورة ── */}
        <Reveal className="md:col-span-5">
          <FounderPhoto
            src={imageSrc}
            alt={imageAlt}
            name={name}
            badge={highlights?.[0]}
            sizes="(max-width: 768px) 100vw, 40vw"
          />
        </Reveal>

        {/* ── النص ── */}
        <Reveal delay={0.15} className="md:col-span-7">
          <span className="kicker mb-5">تعرّف على المؤسس</span>
          <h2 className="text-3xl font-black leading-tight tracking-tight text-text-primary md:text-[2.8rem]">
            {name}
          </h2>
          <p className="mb-7 mt-3 text-lg font-bold text-gradient-accent md:text-xl">{title}</p>

          {/* النبذة */}
          <div className="relative rounded-[var(--radius-md)] border border-glass-white-10 border-r-4 border-r-accent-500 bg-[var(--color-bg-default)]/60 px-6 py-6 backdrop-blur-sm">
            <Quote className="absolute left-4 top-4 h-9 w-9 text-accent-500/20" />
            {lead && (
              <p className="relative text-base font-semibold leading-loose text-text-primary md:text-lg">{lead}</p>
            )}
            {rest.map((p, i) => (
              <p key={i} className="relative mt-3 text-sm leading-loose text-text-secondary md:text-base">
                {p}
              </p>
            ))}
          </div>

          {/* مجالات الخبرة */}
          {expertise && expertise.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {expertise.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-accent-500/30 bg-accent-500/10 px-3.5 py-1.5 text-sm font-semibold text-accent-700 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent-500 hover:bg-accent-500 hover:text-white dark:text-accent-300"
                >
                  <BadgeCheck className="h-4 w-4" />
                  {item}
                </span>
              ))}
            </div>
          )}

          {/* أرقام سريعة */}
          {highlights && highlights.length > 0 && (
            <div className="mt-7 grid max-w-md grid-cols-2 divide-x divide-x-reverse divide-glass-white-15 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)]/60 py-4">
              {highlights.slice(0, 3).map((h) => (
                <div key={h.label} className="flex flex-col items-center gap-1 px-3 text-center">
                  <span className="text-3xl font-black text-gradient-accent">
                    <CountUp value={h.value} />
                  </span>
                  <span className="text-xs font-semibold text-text-muted">{h.label}</span>
                </div>
              ))}
            </div>
          )}

          {/* الأزرار */}
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href={ctaHref} className="group inline-block">
              <Button
                size="lg"
                icon={<ArrowLeft className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1.5" />}
              >
                {ctaLabel}
              </Button>
            </Link>
            {secondaryCtaLabel && secondaryCtaHref && (
              <Link href={secondaryCtaHref}>
                <Button variant="outline" size="lg" icon={<MessageCircle className="h-5 w-5" />}>
                  {secondaryCtaLabel}
                </Button>
              </Link>
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}

export { AboutMiniBio };
