'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Layers, PlayCircle, Users } from 'lucide-react';
import { Card, Badge, Button, RatingStars, PriceDisplay, Skeleton, ImageWithFallback } from '@/components/ui';
import { usePromo } from '@/components/layout/PromoProvider';
import { PromoBadge } from './PromoBadge';
import { BuyNowButton } from './BuyNowButton';
import type { Course } from '@/types';

export interface CourseCardProps {
  course: Course;
  isLoading?: boolean;
  isEnrolled?: boolean;
  /** تقدّم الطالب في الدورة (للمسجّلين فقط) لإظهار زر «أكمل المشاهدة» */
  resume?: {
    href: string;
    percent: number;
    started: boolean;
    done: boolean;
    lessonNumber?: number;
    lessonTitle?: string;
  };
}

const badgeLabels: Record<string, string> = {
  new: 'جديد',
  popular: 'الأكثر طلباً',
  trending: 'رائج',
  sale: 'خصم',
};

function CourseCard({
  course: rawCourse,
  isLoading = false,
  isEnrolled = false,
  resume,
}: CourseCardProps) {
  const promo = usePromo();
  // السعر المعروض بعد الخصم الموسمي (إن كان فعّالًا ومشمولة به هذه الدورة).
  // الزر يستلم السعر الأصلي (rawCourse) ويُطبَّق الخصم عند العرض والدفع.
  const course = useMemo(() => promo.applyToPrice(rawCourse._id, rawCourse), [promo, rawCourse]);

  if (isLoading) {
    return <Skeleton variant="card" className="rounded-[var(--radius-lg)]" />;
  }

  const badgeLabel = course.badge ? badgeLabels[course.badge] : null;
  const hasDiscount = course.originalPrice !== undefined && course.originalPrice > course.price;
  const savings = hasDiscount
    ? Math.round(((course.originalPrice! - course.price) / course.originalPrice!) * 100)
    : 0;
  const isBundle = course.type === 'bundle';
  const showPromoBadge = promo.appliesTo(course._id) && promo.discountPercent > 0;

  const typePill = (
    <span
      className={`${showPromoBadge ? '' : 'absolute left-3 top-3 z-[2] '}inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--mj-line,rgba(255,255,255,0.25))] bg-[var(--mj-yellow,rgba(0,0,0,0.35))] px-3 py-1 text-[11px] font-extrabold text-[var(--mj-ink,#fff)] shadow-[0_2px_0_var(--mj-line,transparent)]`}
    >
      {isBundle ? <Layers className="h-3.5 w-3.5" /> : <PlayCircle className="h-3.5 w-3.5" />}
      {isBundle ? 'باقة' : 'دورة'}
    </span>
  );

  // توهج يتبع الماوس
  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <Card
      variant="interactive"
      onMouseMove={onMove}
      className="spotlight group isolate flex h-full min-w-0 flex-col overflow-hidden rounded-[var(--radius-lg)] p-0"
    >
      {/* ── الصورة ── */}
      <Link href={`/courses/${course.slug}`} className="relative isolate block aspect-[16/10] shrink-0 overflow-hidden transform-gpu">
        <ImageWithFallback
          src={course.thumbnail}
          alt={course.title}
          fill
          className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110 group-hover:rotate-[0.6deg]"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100" />

        {/* زر تشغيل يظهر عند الهوفر */}
        <span className="pointer-events-none absolute left-1/2 top-1/2 z-[1] flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 scale-50 items-center justify-center rounded-full border-[3px] border-[var(--mj-line,transparent)] bg-[var(--mj-yellow,rgba(255,255,255,0.9))] text-[var(--mj-ink,var(--color-orange-600))] opacity-0 shadow-[0_5px_0_var(--mj-line,transparent)] transition-all duration-500 group-hover:scale-100 group-hover:opacity-100">
          <PlayCircle className="h-9 w-9" />
        </span>

        {/* النوع (دورة / باقة) — يسار عادةً، ويُنقل لليمين مع شارة الخصم الموسمي */}
        {!showPromoBadge && typePill}

        {/* عمود الشارات اليمين: بدون إزاحات ثابتة حتى لا تتداخل الشارات */}
        {(showPromoBadge || badgeLabel) && (
          <div className="pointer-events-none absolute right-3 top-3 z-[2] flex flex-col items-end gap-2">
            {showPromoBadge && typePill}
            {badgeLabel && (
              <Badge
                variant="default"
                size="md"
                className="-rotate-3 !border-2 !border-[var(--mj-line,transparent)] !bg-[var(--mj-pink,var(--color-orange-500))] !bg-none !px-3 !text-[var(--mj-ink,#fff)] shadow-[0_2px_0_var(--mj-line,transparent)]"
              >
                {badgeLabel}
              </Badge>
            )}
          </div>
        )}

        {/* شارة الخصم الموسمي (الجمعة البيضاء...) — وردة مسنّنة بشريط معلّق بلون الخصم، أثناء فترة الخصم فقط */}
        {showPromoBadge && (
          <PromoBadge
            name={promo.name}
            percent={promo.discountPercent}
            color={promo.color}
            textColor={promo.textColor}
            className="absolute left-0 top-0 z-[3]"
          />
        )}

        {/* شريط الخصم */}
        {hasDiscount && savings > 0 && (
          <span className="absolute bottom-3 right-3 z-[2] rounded-full border-2 border-[var(--mj-line,transparent)] bg-success px-3 py-1 text-xs font-extrabold text-slate-900 shadow-[0_3px_0_var(--mj-line,transparent)]">
            وفر {savings}%
          </span>
        )}
      </Link>

      {/* ── المحتوى ── */}
      <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
        {(course.reviewCount ?? 0) > 0 && (
          <RatingStars rating={course.rating} reviewCount={course.reviewCount ?? 0} size="sm" />
        )}

        <Link href={`/courses/${course.slug}`} className="block">
          <h3 className="line-clamp-2 min-h-[3.1rem] text-lg font-extrabold leading-snug text-text-primary transition-colors duration-200 group-hover:text-accent-600">
            {course.title}
          </h3>
        </Link>

        {/* المحاضر */}
        <div className="flex items-center gap-2.5">
          <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border-2 border-accent-500/40 bg-accent-500/10">
            {course.instructor?.avatar ? (
              <ImageWithFallback src={course.instructor.avatar as string} alt="" fill sizes="32px" className="object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-xs font-black text-accent-600">
                {course.instructor?.name?.charAt(0)}
              </span>
            )}
          </span>
          <span className="text-sm font-semibold text-text-secondary">{course.instructor?.name}</span>
        </div>

        {/* معلومات سريعة */}
        {(course.duration || (course.studentCount ?? 0) > 0) && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-text-muted">
            {course.duration && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mj-line,var(--glass-white-10))] bg-[color-mix(in_srgb,var(--mj-lilac,var(--color-orange-300))_35%,transparent)] px-2.5 py-1 text-text-primary">
                <Clock className="h-3.5 w-3.5 text-accent-600" />
                {course.duration}
              </span>
            )}
            {(course.studentCount ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mj-line,var(--glass-white-10))] bg-[color-mix(in_srgb,var(--mj-pink,var(--color-orange-300))_28%,transparent)] px-2.5 py-1 text-text-primary">
                <Users className="h-3.5 w-3.5 text-accent-600" />
                {course.studentCount.toLocaleString('ar-EG')} طالب
              </span>
            )}
          </div>
        )}

        {/* السعر + الزر */}
        <div className="mt-auto flex flex-col gap-3 border-t border-dashed border-glass-white-15 pt-4">
          <PriceDisplay
            price={course.price}
            originalPrice={course.originalPrice}
            currency={course.currency}
            size="md"
            showSavings={false}
          />

          {isEnrolled ? (
            <div className="space-y-2.5">
              {resume && resume.started && !resume.done && (
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate text-text-secondary">
                      {resume.lessonNumber ? `الدرس ${resume.lessonNumber}` : 'تقدمك'}
                      {resume.lessonTitle ? ` · ${resume.lessonTitle}` : ''}
                    </span>
                    <b className="shrink-0 tabular-nums text-accent-600">{resume.percent}%</b>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={resume.percent}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-glass-white-10"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-accent-500 to-accent-700"
                      style={{ width: `${resume.percent}%` }}
                    />
                  </div>
                </div>
              )}
              <Link href={resume?.href ?? `/courses/${course.slug}/watch`} className="group/btn block">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  icon={<ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover/btn:-translate-x-1.5" />}
                >
                  {resume?.done ? 'مراجعة الدورة' : resume?.started ? 'أكمل المشاهدة' : 'ابدأ التعلم'}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex gap-2">
              <BuyNowButton course={rawCourse} size="md" className="flex-1" />
              <Link href={`/courses/${course.slug}`} aria-label="التفاصيل">
                <Button variant="outline" size="icon" aria-label="التفاصيل" icon={<ArrowLeft className="h-4 w-4" />} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </Card>

  );
}

export { CourseCard };
