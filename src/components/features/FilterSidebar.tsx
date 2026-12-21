'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';

export interface FilterSidebarProps {
  selectedTypes: string[];
  selectedCategories: string[];
  categories: { slug: string; name: string; count: number }[];
  onTypeChange: (types: string[]) => void;
  onCategoryChange: (categories: string[]) => void;
  onClear: () => void;
}

const TYPE_OPTIONS = [{ value: 'course', label: 'دورات' }];

function FilterSidebar({
  selectedTypes,
  selectedCategories,
  categories,
  onTypeChange,
  onCategoryChange,
  onClear,
}: FilterSidebarProps) {
  const hasActiveFilters = selectedTypes.length > 0 || selectedCategories.length > 0;

  function toggleType(value: string) {
    const exists = selectedTypes.includes(value);
    if (exists) {
      onTypeChange(selectedTypes.filter((t) => t !== value));
    } else {
      onTypeChange([...selectedTypes, value]);
    }
  }

  function toggleCategory(slug: string) {
    const exists = selectedCategories.includes(slug);
    if (exists) {
      onCategoryChange(selectedCategories.filter((c) => c !== slug));
    } else {
      onCategoryChange([...selectedCategories, slug]);
    }
  }
  return (
    <Card variant="default" className="p-5">
      {/* Section 1: النوع */}
      <div>
        <h3 className="text-sm font-semibold text-text-primary mb-3">النوع</h3>
        <div className="flex gap-2 flex-wrap">
          {TYPE_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant={selectedTypes.includes(option.value) ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => toggleType(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Divider */}
      <hr className="border-glass-white-8 my-5" />

      {/* Section 2: التصنيفات */}
      <div>
        <h3 className="text-sm font-semibold text-text-primary mb-3">التصنيفات</h3>
        {categories.length === 0 ? (
          <p className="text-sm text-text-muted">لا توجد تصنيفات</p>
        ) : (
          <div className="flex flex-col gap-2">
            {categories.map((cat) => (
              <Checkbox
                key={cat.slug}
                label={`${cat.name} (${cat.count})`}
                checked={selectedCategories.includes(cat.slug)}
                onChange={() => toggleCategory(cat.slug)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Clear All */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" className="text-accent mt-4" onClick={onClear}>
          مسح الكل
        </Button>
      )}
    </Card>
  );
}

export { FilterSidebar };
