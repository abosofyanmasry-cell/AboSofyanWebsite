'use client';

// ============================================================
// Lightbox — معرض صور بملء الشاشة (مثل واتساب)
// تنقّل بالأسهم أو بالسحب، عدّاد، وشريط مصغّرات لأكثر من صورة
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { X, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LightboxProps {
  urls: string[];
  index?: number;
  onClose: () => void;
}

export function Lightbox({ urls, index = 0, onClose }: LightboxProps) {
  const [current, setCurrent] = useState(Math.min(Math.max(index, 0), urls.length - 1));
  const touchStartX = useRef<number | null>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const many = urls.length > 1;

  const go = useCallback(
    (delta: number) => setCurrent((c) => Math.min(urls.length - 1, Math.max(0, c + delta))),
    [urls.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // الواجهة RTL: السهم الأيسر = التالي، الأيمن = السابق
      else if (e.key === 'ArrowLeft') go(1);
      else if (e.key === 'ArrowRight') go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, go]);

  // إبقاء المصغّر الحالي ظاهرًا
  useEffect(() => {
    const el = thumbsRef.current?.children[current] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [current]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 50) return;
    // السحب لليسار = التالي (اتجاه RTL)
    go(dx < 0 ? 1 : -1);
  };

  const url = urls[current];

  return (
    <div
      className="fixed inset-0 z-[800] flex flex-col bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label="عرض الصور"
      onClick={onClose}
    >
      <div className="flex items-center gap-2 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="إغلاق">
          <X size={20} />
        </button>
        {many && (
          <span dir="ltr" className="flex-1 text-center text-sm font-semibold text-white">
            {current + 1} / {urls.length}
          </span>
        )}
        {!many && <span className="flex-1" />}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          aria-label="فتح الصورة في تبويب جديد"
        >
          <ExternalLink size={18} />
        </a>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {many && current < urls.length - 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            className="absolute start-2 z-10 hidden h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:flex"
            aria-label="الصورة التالية"
          >
            <ChevronLeft size={24} />
          </button>
        )}
        {many && current > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            className="absolute end-2 z-10 hidden h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 sm:flex"
            aria-label="الصورة السابقة"
          >
            <ChevronRight size={24} />
          </button>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={url}
          src={url}
          alt={`صورة ${current + 1}`}
          draggable={false}
          className="max-h-full max-w-full select-none rounded-md object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {many && (
        <div
          ref={thumbsRef}
          className="flex gap-1.5 overflow-x-auto px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] thin-scrollbar"
          onClick={(e) => e.stopPropagation()}
        >
          {urls.map((u, i) => (
            <button
              key={u + i}
              type="button"
              onClick={() => setCurrent(i)}
              className={cn(
                'h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 transition-opacity',
                i === current ? 'border-white opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
              )}
              aria-label={`الانتقال للصورة ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
