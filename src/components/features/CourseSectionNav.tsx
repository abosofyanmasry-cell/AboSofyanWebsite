'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface CourseSectionNavItem {
  id: string;
  label: string;
}

/**
 * شريط تنقل ثابت أعلى صفحة الدورة: يقفز للأقسام (نبذة، المحتوى، المدرب، التقييمات)
 * ويحدّد القسم الحالي تلقائيًا أثناء التمرير.
 */
function CourseSectionNav({ items }: { items: CourseSectionNavItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    const els = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => !!el);
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-120px 0px -60% 0px', threshold: 0 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [items]);

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActive(id);
  };

  return (
    <nav
      aria-label="أقسام الدورة"
      className="sticky top-[calc(72px+var(--promo-h,0px))] md:top-[calc(80px+var(--promo-h,0px))] z-30 -mx-4 px-4 py-2.5 mt-6 bg-[var(--color-bg-default)]/90 backdrop-blur-md border-y border-glass-white-10"
    >
      <ul className="flex gap-2 overflow-x-auto thin-scrollbar">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <button
              type="button"
              onClick={() => jump(item.id)}
              aria-current={active === item.id ? 'true' : undefined}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-semibold transition-colors whitespace-nowrap',
                active === item.id
                  ? 'bg-accent-solid text-white shadow-sm'
                  : 'text-text-primary bg-glass-white-6 hover:bg-glass-white-10'
              )}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export { CourseSectionNav };
