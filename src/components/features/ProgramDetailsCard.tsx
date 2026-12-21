import React from 'react';
import { Card } from '@/components/ui';

export interface DetailItem {
  icon: React.ReactNode;
  label: string;
  value: string;
}

export interface ProgramDetailsCardProps {
  details: DetailItem[];
}

function ProgramDetailsCard({ details }: ProgramDetailsCardProps) {
  if (!details || details.length === 0) return null;

  return (
    <Card className="rounded-[var(--radius-lg)] p-6">
      <div className="space-y-0">
        {details.map((item, i) => (
          <React.Fragment key={i}>
            <div className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <span className="w-5 h-5 text-accent-400 flex-shrink-0">
                {item.icon}
              </span>
              <span className="text-sm text-text-muted min-w-[70px]">{item.label}</span>
              <span className="text-sm text-text-primary font-medium">{item.value}</span>
            </div>
            {i < details.length - 1 && (
              <div className="border-b border-glass-white-8" />
            )}
          </React.Fragment>
        ))}
      </div>
    </Card>
  );
}

export { ProgramDetailsCard };
