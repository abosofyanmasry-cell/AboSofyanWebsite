'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface TopScrollTableProps {
  children: React.ReactNode;
  className?: string;
  /** الحد الأدنى لعرض المحتوى الداخلي (لإظهار الشريط في الشاشات الصغيرة) */
  minWidth?: number;
}

/**
 * يلفّ أي جدول/قائمة عريضة ويضيف شريط تحريك أفقي علوي متزامن مع الشريط السفلي،
 * فلا يحتاج المدير للنزول لآخر الجدول لتحريكه يمينًا ويسارًا.
 * يظهر الشريط العلوي فقط عندما يكون المحتوى أعرض من الشاشة.
 */
function TopScrollTable({ children, className, minWidth }: TopScrollTableProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);
  const [contentWidth, setContentWidth] = useState(0);
  const [overflowing, setOverflowing] = useState(false);

  const measure = useCallback(() => {
    const body = bodyRef.current;
    if (!body) return;
    setContentWidth(body.scrollWidth);
    setOverflowing(body.scrollWidth > body.clientWidth + 1);
  }, []);

  useEffect(() => {
    measure();
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    Array.from(body.children).forEach((child) => ro.observe(child));
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, children]);

  const sync = (from: 'top' | 'body') => () => {
    if (syncing.current) {
      syncing.current = false;
      return;
    }
    const source = from === 'top' ? topRef.current : bodyRef.current;
    const target = from === 'top' ? bodyRef.current : topRef.current;
    if (!source || !target) return;
    syncing.current = true;
    target.scrollLeft = source.scrollLeft;
  };

  return (
    <div className={cn('top-scroll-table', className)}>
      <div
        ref={topRef}
        onScroll={sync('top')}
        className={cn('top-scroll-bar thin-scrollbar', !overflowing && 'hidden')}
        aria-hidden="true"
      >
        <div style={{ width: contentWidth, height: 1 }} />
      </div>
      <div ref={bodyRef} onScroll={sync('body')} className="top-scroll-body thin-scrollbar">
        <div style={minWidth ? { minWidth } : undefined}>{children}</div>
      </div>
    </div>
  );
}

export { TopScrollTable };
