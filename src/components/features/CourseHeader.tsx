'use client';

import { useState } from 'react';
import { Badge, Button, RatingStars, PriceDisplay, ImageWithFallback } from '@/components/ui';
import { Link2, Check } from 'lucide-react';
import { BuyNowButton } from './BuyNowButton';
import type { Course } from '@/types';

export interface CourseHeaderProps {
  course: Course;
}

const badgeLabels: Record<string, string> = {
  new: 'جديد',
  popular: 'الأكثر طلباً',
  trending: 'رائج',
  sale: 'خصم',
};

function CourseHeader({ course }: CourseHeaderProps) {
  const badgeLabel = course.badge ? badgeLabels[course.badge] : null;
  const instructor = course.instructor;
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/courses/${course.slug}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('[CourseHeader] copy link error:', err);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="relative aspect-video rounded-[var(--radius-lg)] overflow-hidden">
        <ImageWithFallback
          src={course.thumbnail}
          alt={course.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
        {badgeLabel && (
          <Badge variant="default" size="sm" className="absolute top-3 right-3">
            {badgeLabel}
          </Badge>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-bold text-text-primary">{course.title}</h1>

        <div className="flex flex-wrap items-center gap-2">
          {course.categories?.map((cat, i) => (
            <Badge key={i} variant="outline" size="sm">
              {cat}
            </Badge>
          ))}
          {course.duration && (
            <Badge variant="outline" size="sm">
              {course.duration}
            </Badge>
          )}
        </div>

        <RatingStars rating={course.rating} reviewCount={course.reviewCount ?? 0} size="sm" />

        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0">
            <ImageWithFallback
              src={instructor?.avatar}
              alt={instructor?.name ?? ''}
              fill
              className="object-cover"
              sizes="40px"
            />
          </div>
          <div>
            <p className="text-sm font-semibold text-text-primary">{instructor!.name}</p>
            {instructor?.title && (
              <p className="text-xs text-text-muted">{instructor.title}</p>
            )}
          </div>
        </div>

        {course.description && (
          <p className="text-sm text-text-secondary">{course.description}</p>
        )}

        <div className="flex items-center gap-4 mt-auto pt-4">
          <PriceDisplay
            price={course.price}
            originalPrice={course.originalPrice}
            currency={course.currency}
            size="lg"
          />
          <BuyNowButton course={course} size="lg" />
          <Button variant="ghost" size="lg" onClick={handleCopyLink} title="نسخ رابط الدورة لدعوة صديق">
            {copied ? <Check size={16} /> : <Link2 size={16} />}
            {copied ? 'تم النسخ' : 'ادعُ صديقًا'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export { CourseHeader };
