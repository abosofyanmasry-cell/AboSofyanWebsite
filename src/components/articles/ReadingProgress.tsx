'use client';

import { useEffect, useRef } from 'react';

/** شريط تقدّم القراءة أعلى الصفحة */
export function ReadingProgress({ targetId }: { targetId: string }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    let raf = 0;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const done = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), Math.max(total, 1));
      if (bar.current) bar.current.style.transform = `scaleX(${total > 0 ? done / total : 1})`;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [targetId]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[var(--promo-h,0px)] z-[310] h-[3px] bg-transparent"
      aria-hidden
    >
      <div
        ref={bar}
        className="h-full origin-right scale-x-0 bg-gradient-to-l from-accent-500 via-accent-400 to-navy-400"
      />
    </div>
  );
}
