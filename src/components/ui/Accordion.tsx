'use client';

import React, { useState, useCallback, useId } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

// ── Types ──

export interface AccordionItem {
  /** Unique identifier */
  id: string;
  /** Title / trigger text */
  title: string;
  /** Content to show when expanded */
  content: React.ReactNode;
}

export type AccordionType = 'single' | 'multiple';

export interface AccordionProps {
  /** Array of accordion items */
  items: AccordionItem[];
  /** Single or multiple open items */
  type?: AccordionType;
  /** Item ids that should be expanded by default (e.g. sections containing free preview lessons) */
  defaultOpenIds?: string[];
  /** Additional className */
  className?: string;
}

// ── AccordionItem Component ──

interface AccordionItemComponentProps {
  item: AccordionItem;
  isOpen: boolean;
  onToggle: () => void;
  index: number;
}

function AccordionItemComponent({ item, isOpen, onToggle, index }: AccordionItemComponentProps) {
  const contentId = useId();
  const buttonId = `accordion-trigger-${item.id}`;

  return (
    <div className="border-b border-glass-white-8 last:border-b-0">
      {/* Trigger */}
      <button
        id={buttonId}
        type="button"
        role="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        className={cn(
          'flex items-center justify-between w-full text-right',
          'px-5 py-4 text-sm font-medium text-text-primary',
          'transition-colors duration-150',
          'hover:bg-glass-white-6',
          'focus-visible:outline-none rounded-sm',
          'rtl:flex-row-reverse'
        )}
        onClick={onToggle}
        onKeyDown={(e) => {
          // Enter or Space to toggle
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
          // Arrow key navigation between items would be handled by parent
        }}
      >
        <span className="flex-1">{item.title}</span>
        <ChevronDown
          size={20}
          className={cn(
            'shrink-0 text-accent transition-transform duration-250 ease-in-out',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* Content */}
      <div
        id={contentId}
        role="region"
        aria-labelledby={buttonId}
        className={cn(
          'grid transition-all duration-250 ease-in-out',
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 text-sm text-text-secondary leading-relaxed">
            {item.content}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Accordion (Main) ──

function Accordion({ items, type = 'single', defaultOpenIds, className }: AccordionProps) {
  const [openItems, setOpenItems] = useState<Set<string>>(() => new Set(defaultOpenIds ?? []));

  const handleToggle = useCallback(
    (itemId: string) => {
      setOpenItems((prev) => {
        const next = new Set(prev);
        if (next.has(itemId)) {
          next.delete(itemId);
        } else {
          if (type === 'single') {
            // Close any previously open item
            next.clear();
          }
          next.add(itemId);
        }
        return next;
      });
    },
    [type]
  );

  // Keyboard navigation between items
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, index: number) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;

      e.preventDefault();
      const direction = e.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (index + direction + items.length) % items.length;
      const nextButton = document.getElementById(`accordion-trigger-${items[nextIndex].id}`);
      nextButton?.focus();
    },
    [items]
  );

  return (
    <div className={cn('rounded-md bg-transparent', className)}>
      {items.map((item, index) => (
        <div key={item.id} onKeyDown={(e) => handleKeyDown(e, index)}>
          <AccordionItemComponent
            item={item}
            isOpen={openItems.has(item.id)}
            onToggle={() => handleToggle(item.id)}
            index={index}
          />
        </div>
      ))}
    </div>
  );
}

export { Accordion };
