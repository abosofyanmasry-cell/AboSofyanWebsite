import { Award, BadgeCheck } from 'lucide-react';
import { ImageWithFallback } from '@/components/ui';
import './founder-photo.css';

export interface FounderPhotoProps {
  src: string;
  alt: string;
  name: string;
  /** بادج الخبرة العائم (اختياري) */
  badge?: { value: string; label: string };
  priority?: boolean;
  sizes?: string;
}

/** إطار صورة المؤسس بأسلوب الستيكر — مشترك بين الصفحة الرئيسية وصفحة «عن أبو سفيان». */
export function FounderPhoto({
  src,
  alt,
  name,
  badge,
  priority,
  sizes = '(max-width: 768px) 100vw, 40vw',
}: FounderPhotoProps) {
  return (
    <div className="fp">
      <span className="fp-stitch" aria-hidden="true" />
      <span className="fp-card" aria-hidden="true" />
      <span className="fp-dots" aria-hidden="true" />

      <figure className="fp-frame">
        <ImageWithFallback src={src} alt={alt} fill priority={priority} sizes={sizes} className="fp-img" />
      </figure>

      <span className="fp-spark" aria-hidden="true">✦</span>

      <div className="fp-name">
        <BadgeCheck aria-hidden="true" />
        <span>{name}</span>
      </div>

      {badge && (
        <div className="fp-badge">
          <span className="fp-badge-icon">
            <Award aria-hidden="true" />
          </span>
          <div>
            <b>{badge.value}</b>
            <small>{badge.label}</small>
          </div>
        </div>
      )}
    </div>
  );
}
