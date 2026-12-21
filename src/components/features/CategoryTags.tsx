'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';

export interface CategoryTagsProps {
  categories: { slug: string; name: string }[];
  activeSlug?: string;
  onSelect: (slug: string) => void;
}

function CategoryTags({ categories, activeSlug, onSelect }: CategoryTagsProps) {
  if (categories.length === 0) return null;

  return (
    <div
      className="flex gap-2 overflow-x-auto pb-2 scrollbar-hidden"
    >
      {categories.map((cat) => (
        <Badge
          key={cat.slug}
          variant={cat.slug === activeSlug ? 'default' : 'outline'}
          className={cn(
            'cursor-pointer whitespace-nowrap shrink-0',
            'transition-all duration-150',
            cat.slug === activeSlug
              ? 'hover:bg-accent-600'
              : 'hover:bg-glass-white-15'
          )}
          onClick={() => onSelect(cat.slug)}
        >
          {cat.name}
        </Badge>
      ))}
    </div>
  );
}

export { CategoryTags };
