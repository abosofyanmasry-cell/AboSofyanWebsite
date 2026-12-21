'use client';

import { useEffect, useState } from 'react';
import { ListTree } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TocItem } from '@/lib/article-utils';

/** فهرس المقال مع تمييز القسم الذي يقرؤه الزائر الآن */
export function ArticleToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    if (items.length === 0) return;
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-110px 0px -65% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav aria-label="فهرس المقال" className="panel !p-5">
      <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-text-primary">
        <ListTree size={16} className="text-accent" />
        في هذا المقال
      </p>
      <ul className="space-y-0.5 border-r border-glass-white-10">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={cn(
                '-mr-px block border-r-2 py-1.5 text-sm leading-snug transition-colors',
                item.level === 3 ? 'pr-7' : 'pr-4',
                active === item.id
                  ? 'border-accent font-bold text-accent'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
