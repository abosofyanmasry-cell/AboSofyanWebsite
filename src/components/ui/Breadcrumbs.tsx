import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  if (items.length <= 1) {
    return (
      <span className={cn('text-sm text-text-primary font-semibold', className)}>
        {items[0]?.label}
      </span>
    );
  }

  return (
    <nav
      className={cn(
        'glass-subtle p-3 rounded-lg',
        'flex items-center min-w-0 max-w-full overflow-hidden',
        className
      )}
      aria-label="Breadcrumb"
    >
      <ol className="flex items-center gap-0 min-w-0 max-w-full">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className={isLast ? 'flex items-center min-w-0' : 'flex items-center shrink-0'}>
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="text-sm text-text-secondary hover:text-accent transition-colors duration-150"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="text-sm text-text-primary font-semibold truncate">
                  {item.label}
                </span>
              )}

              {!isLast && (
                <span className="text-sm text-text-muted mx-2" aria-hidden="true">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumbs };
