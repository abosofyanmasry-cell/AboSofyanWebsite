'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface LessonTabDef {
  id: string;
  label: string;
  icon: ReactNode;
  count?: number;
}

/** شريط تبويبات تحت الفيديو — قابل للتمرير أفقيًا على الجوال ويدعم الأسهم */
export function LessonTabs({
  tabs,
  active,
  onChange,
  idPrefix,
}: {
  tabs: LessonTabDef[];
  active: string;
  onChange: (id: string) => void;
  idPrefix: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    // واجهة RTL: السهم الأيسر = التبويب التالي. نوقف الانتشار حتى لا يتحول لتنقل بين الدروس.
    let next = -1;
    if (e.key === 'ArrowLeft') next = (index + 1) % tabs.length;
    else if (e.key === 'ArrowRight') next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    e.stopPropagation();
    const id = tabs[next].id;
    onChange(id);
    refs.current[id]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="تفاصيل الدرس"
      className="flex gap-1 overflow-x-auto border-b border-glass-white-10 px-2 pt-2 thin-scrollbar sm:px-4"
    >
      {tabs.map((t, i) => {
        const selected = t.id === active;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            id={`${idPrefix}-tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${t.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-t-[var(--radius-sm)] px-3 py-3 text-sm font-bold transition-colors sm:px-4 ${
              selected ? 'text-accent-text' : 'text-text-secondary hover:bg-glass-white-4 hover:text-text-primary'
            }`}
          >
            <span aria-hidden="true" className="[&>svg]:h-4 [&>svg]:w-4">
              {t.icon}
            </span>
            {t.label}
            {typeof t.count === 'number' && t.count > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                  selected ? 'bg-accent-solid text-white' : 'bg-glass-white-10 text-text-secondary'
                }`}
              >
                {t.count}
              </span>
            )}
            <span
              aria-hidden="true"
              className={`absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent-solid transition-opacity ${
                selected ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
