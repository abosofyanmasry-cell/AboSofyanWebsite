'use client';

// ============================================================
// CatalogCourseCard — بطاقة الدورة في صفحة الدورات
// الصورة ← (عدد الفصول | المدة) ← العنوان ← المحاضر ← السعر والأزرار
// تحتفظ بكل وظائف البطاقة القديمة: الخصم الموسمي، الشراء، أكمل المشاهدة.
// ============================================================

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Layers } from 'lucide-react';
import { Button, PriceDisplay, RatingStars, ImageWithFallback } from '@/components/ui';
import { usePromo } from '@/components/layout/PromoProvider';
import { PromoBadge } from './PromoBadge';
import { BuyNowButton } from './BuyNowButton';
import type { Course } from '@/types';
import type { CourseCardProps } from './CourseCard';

const BADGE_LABELS: Record<string, string> = {
  new: '🔥 جديد',
  popular: '⭐ الأكثر مبيعًا',
  trending: '📈 رائج',
  sale: '🏷️ خصم',
};

/** «فصل واحد» / «فصلان» / «٣ فصول» / «١١ فصل» */
function chaptersLabel(n: number) {
  if (n === 1) return 'فصل واحد';
  if (n === 2) return 'فصلان';
  if (n <= 10) return `${n.toLocaleString('ar-EG')} فصول`;
  return `${n.toLocaleString('ar-EG')} فصل`;
}

export function CatalogCourseCard({ course: rawCourse, isEnrolled = false, resume }: CourseCardProps) {
  const promo = usePromo();
  // السعر المعروض بعد الخصم الموسمي؛ الزر يستلم السعر الأصلي ويُطبَّق الخصم عند الدفع
  const course: Course = useMemo(() => promo.applyToPrice(rawCourse._id, rawCourse), [promo, rawCourse]);

  const isBundle = course.type === 'bundle';
  const isFree = !(rawCourse.price > 0);
  const chapters = course.curriculum?.length ?? 0;
  const hasDiscount = course.originalPrice !== undefined && course.originalPrice > course.price;
  const savings = hasDiscount ? Math.round(((course.originalPrice! - course.price) / course.originalPrice!) * 100) : 0;
  const showPromoBadge = promo.appliesTo(course._id) && promo.discountPercent > 0;

  // شارة واحدة: شارة الدورة، وإلا «مجاني»، وإلا «باقة»
  const badge = course.badge ? BADGE_LABELS[course.badge] : isFree ? '🎁 مجاني' : isBundle ? '📦 باقة' : null;
  const goldBadge = !course.badge && (isFree || isBundle);

  const href = `/courses/${course.slug}`;

  return (
    <article className="cc">
      {badge && <span className={`cc-badge${goldBadge ? ' is-gold' : ''}`}>{badge}</span>}

      {showPromoBadge && (
        <PromoBadge
          name={promo.name}
          percent={promo.discountPercent}
          color={promo.color}
          textColor={promo.textColor}
          className="absolute right-3 top-0 z-10"
        />
      )}

      <Link
        href={href}
        className="cc-img"
        aria-label={course.title}
        style={course.thumbnail ? ({ ['--cc-bg' as string]: `url("${course.thumbnail}")` } as React.CSSProperties) : undefined}
      >
        <ImageWithFallback
          src={course.thumbnail}
          alt={course.title}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw"
        />
      </Link>

      <div className="cc-meta">
        <span>
          <Layers aria-hidden="true" />
          {isBundle ? 'باقة دورات' : chapters > 0 ? chaptersLabel(chapters) : 'دورة'}
        </span>
        {course.duration && (
          <span>
            <Clock aria-hidden="true" />
            {course.duration}
          </span>
        )}
      </div>

      <div className="cc-body">
        {(course.reviewCount ?? 0) > 0 && (
          <RatingStars rating={course.rating} reviewCount={course.reviewCount ?? 0} size="sm" />
        )}

        <h3 className="cc-title">
          <Link href={href}>{course.title}</Link>
        </h3>

        <div className="cc-by">
          <span className="cc-av">
            {course.instructor.avatar ? (
              <ImageWithFallback src={course.instructor.avatar} alt="" fill sizes="32px" className="object-cover" />
            ) : (
              course.instructor.name?.charAt(0)
            )}
          </span>
          <span>{course.instructor.name}</span>
        </div>

        <div className="cc-foot">
          <div className="flex flex-wrap items-center gap-2">
            <PriceDisplay
              price={course.price}
              originalPrice={course.originalPrice}
              currency={course.currency}
              size="md"
              showSavings={false}
            />
            {hasDiscount && savings > 0 && <span className="cc-save">وفر {savings}%</span>}
          </div>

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
              <Link href={resume?.href ?? `${href}/watch`} className="group/btn block">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  icon={<ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover/btn:-translate-x-1.5" />}
                >
                  {resume?.done ? 'مراجعة الدورة' : resume?.started ? 'أكمل التعلم' : 'ابدأ التعلم'}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="cc-actions">
              <BuyNowButton course={rawCourse} size="md" className="flex-1" />
              <Link href={href} aria-label="التفاصيل">
                <Button variant="outline" size="icon" aria-label="التفاصيل" icon={<ArrowLeft className="h-4 w-4" />} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
