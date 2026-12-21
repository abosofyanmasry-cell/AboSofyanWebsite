// ============================================================
// TrackCard — بطاقة المسار (صفحة المسارات + المسارات الأخرى + معاينة لوحة المدير)
// الغلاف ← الإحصاءات ← الوصف ← «خريطة» الدورات بالترتيب ← السعر والتوفير
// البطاقة كلها قابلة للنقر عبر رابط العنوان (stretched link).
// ============================================================

import type React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Clock, Layers, PlayCircle, Route, Sparkles } from 'lucide-react';
import type { TrackCardType } from '@/actions/tracks';
import { coursesLabel, discountDaysLeft, formatMinutes } from '@/lib/track-utils';
import { TrackPrice } from './TrackPrice';
import './tracks.css';

export interface TrackCardProps {
  track: TrackCardType;
  /** بطاقة عريضة (للمسار المميّز الأول في الشبكة) */
  wide?: boolean;
  /** معاينة داخل لوحة المدير: بلا روابط ولا تفاعل */
  preview?: boolean;
  /** أول صورة في الصفحة */
  priority?: boolean;
}

const ROUTE_PREVIEW = 4;

export function TrackCard({ track, wide = false, preview = false, priority = false }: TrackCardProps) {
  const href = `/tracks/${encodeURIComponent(track.slug)}`;
  const days = track.discountActive ? discountDaysLeft(track.discountEndsAt) : null;
  const route = track.route.slice(0, ROUTE_PREVIEW);
  const hidden = track.route.length - route.length;

  return (
    <article className={`trk-card${wide ? ' is-wide' : ''}${track.isFeatured ? ' is-featured' : ''}${preview ? ' is-preview' : ''}`}>
      <div className="trk-cover" style={track.image ? ({ ['--trk-bg' as string]: `url("${track.image}")` } as React.CSSProperties) : undefined}>
        {track.image ? (
          <Image
            src={track.image}
            alt=""
            fill
            unoptimized
            priority={priority}
            sizes={wide ? '(max-width: 860px) 100vw, 50vw' : '(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw'}
          />
        ) : (
          <span className="trk-cover-empty" aria-hidden="true">
            <Route size={wide ? 64 : 48} />
          </span>
        )}
        {track.isFeatured && <span className="trk-ribbon">⭐ مسار مميّز</span>}
        {track.level && (
          <span className="trk-level">
            <Sparkles aria-hidden="true" />
            {track.level}
          </span>
        )}
      </div>

      <div className="trk-body">
        <h3 className="trk-title">
          {preview ? track.title || 'عنوان المسار' : <Link href={href} className="trk-link">{track.title}</Link>}
        </h3>

        <ul className="trk-stats">
          <li>
            <Layers aria-hidden="true" />
            {coursesLabel(track.coursesCount)}
          </li>
          {track.totalLessons > 0 && (
            <li>
              <PlayCircle aria-hidden="true" />
              {track.totalLessons.toLocaleString('ar-EG')} درسًا
            </li>
          )}
          {track.totalMinutes > 0 && (
            <li>
              <Clock aria-hidden="true" />
              {formatMinutes(track.totalMinutes)}
            </li>
          )}
        </ul>

        {track.description && <p className="trk-desc">{track.description}</p>}

        {route.length > 0 && (
          <ol className="trk-route" aria-label="ترتيب الدورات داخل المسار">
            {route.map((c, i) => (
              <li key={c.slug}>
                <i>{(i + 1).toLocaleString('ar-EG')}</i>
                <span>{c.title}</span>
              </li>
            ))}
            {hidden > 0 && (
              <li className="is-more">
                <i aria-hidden="true">…</i>
                <span>و{coursesLabel(hidden)} أخرى</span>
              </li>
            )}
          </ol>
        )}

        <div className="trk-foot">
          <div className="trk-foot-row">
            <TrackPrice
              price={track.price}
              finalPrice={track.finalPrice}
              priceUSD={track.priceUSD}
              finalPriceUSD={track.finalPriceUSD}
              discountActive={track.discountActive}
              discountPercent={track.discountPercent}
              separateValue={track.coursesValue}
              separateValueUSD={track.coursesValueUSD}
              size="md"
            />
            <span className="trk-go">
              استعرض المسار
              <ArrowLeft size={16} aria-hidden="true" />
            </span>
          </div>
          {days !== null && days <= 30 && <p className="trk-timer">ينتهي الخصم خلال {days === 1 ? 'يوم واحد' : `${days.toLocaleString('ar-EG')} يومًا`}</p>}
        </div>
      </div>
    </article>
  );
}
