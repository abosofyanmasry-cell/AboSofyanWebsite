'use client';

// ============================================================
// CatalogDropdown — قائمة منسدلة مخصّصة مع بحث داخلي (للمحاضر / التصنيف / الترتيب)
// • تدعم لوحة المفاتيح: ↑ ↓ Enter Esc Tab
// • «الكل» تظهر أولًا ويفصلها خط عن بقية الخيارات
// ============================================================

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CatalogDropdownOption {
  value: string;
  label: string;
  /** عدد العناصر (يُعرض كشارة صغيرة) */
  count?: number;
}

export interface CatalogDropdownProps {
  options: CatalogDropdownOption[];
  value: string;
  onChange: (value: string) => void;
  /** أيقونة الزر */
  icon: React.ReactNode;
  /** اسم الفلتر لقارئات الشاشة (مثل: المحاضر) */
  name: string;
  /** القيمة الافتراضية التي لا تُعدّ «فلتر مفعّل» (الافتراضي: all) */
  neutralValue?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  /** خط فاصل بعد خيار «الكل» (يُعطَّل في قائمة الترتيب) */
  separator?: boolean;
}

export function CatalogDropdown({
  options,
  value,
  onChange,
  icon,
  name,
  neutralValue = 'all',
  searchable = true,
  searchPlaceholder = 'ابحث...',
  separator = true,
}: CatalogDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? options[0];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.value !== neutralValue && o.label.toLowerCase().includes(q));
  }, [options, query, neutralValue]);

  // إغلاق عند الضغط خارج القائمة
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // إبقاء العنصر النشط ظاهرًا أثناء التنقل بالأسهم
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const openMenu = () => {
    setQuery('');
    const idx = options.findIndex((o) => o.value === value);
    setActive(idx < 0 ? 0 : idx);
    setOpen(true);
    // التركيز على حقل البحث بعد ظهور اللوحة
    setTimeout(() => (searchable ? inputRef.current : listRef.current)?.focus({ preventScroll: true }), 0);
  };

  const close = (refocus = false) => {
    setOpen(false);
    if (refocus) btnRef.current?.focus({ preventScroll: true });
  };

  const choose = (opt: CatalogDropdownOption) => {
    if (opt.value !== value) onChange(opt.value);
    close(true);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (visible.length ? (i + 1) % visible.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (visible.length ? (i - 1 + visible.length) % visible.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visible[active]) choose(visible[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      close(false);
    }
  };

  return (
    <div ref={wrapRef} className={cn('cat-dd', open && 'is-open', value !== neutralValue && 'has-value')}>
      <button
        ref={btnRef}
        type="button"
        className="cat-dd-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${name}: ${selected?.label ?? ''}`}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            openMenu();
          }
        }}
      >
        <span className="cat-dd-ic" aria-hidden="true">
          {icon}
        </span>
        <span className="cat-dd-label">{selected?.label}</span>
        <ChevronDown className="cat-dd-chev" size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="cat-dd-panel" onKeyDown={onKeyDown}>
          {searchable && (
            <div className="cat-dd-search">
              <Search aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                autoComplete="off"
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
              />
            </div>
          )}
          {/* عند غياب البحث نمنح القائمة نفسها التركيز لتعمل الأسهم */}
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={name}
            tabIndex={searchable ? -1 : 0}
            style={{ outline: 'none' }}
            className="cat-dd-list"
          >
            {visible.map((opt, i) => (
              <React.Fragment key={opt.value}>
                <li
                  role="option"
                  aria-selected={opt.value === value}
                  data-active={i === active}
                  className={cn('cat-dd-opt', i === active && 'is-active', opt.value === value && 'is-selected')}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(opt)}
                >
                  <span className="txt">{opt.label}</span>
                  {typeof opt.count === 'number' && <span className="cnt">{opt.count.toLocaleString('ar-EG')}</span>}
                  {opt.value === value && <Check size={15} aria-hidden="true" />}
                </li>
                {separator && opt.value === neutralValue && !query.trim() && visible.length > 1 && (
                  <li role="separator" className="cat-dd-sep" />
                )}
              </React.Fragment>
            ))}
          </ul>
          {visible.length === 0 && <p className="cat-dd-empty">لا توجد نتائج مطابقة</p>}
        </div>
      )}
    </div>
  );
}
