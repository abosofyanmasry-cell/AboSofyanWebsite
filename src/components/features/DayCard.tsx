import { Card } from '@/components/ui';
import { Clock, Check } from 'lucide-react';

export interface DayCardProps {
  day: string;
  title: string;
  items: string[];
  duration?: string;
}

function DayCard({ day, title, items, duration }: DayCardProps) {
  return (
    <Card className="rounded-[var(--radius-lg)] p-6 border-r-4 border-accent-400">
      <p className="text-xs uppercase tracking-wider text-text-muted">{day}</p>
      <p className="text-lg font-semibold text-text-primary mt-1">{title}</p>

      {duration && (
        <div className="flex items-center gap-1.5 text-sm text-text-muted mt-1">
          <Clock className="w-4 h-4" />
          <span>{duration}</span>
        </div>
      )}

      {items && items.length > 0 && (
        <ul className="mt-4 space-y-2">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-text-secondary">
              <Check className="w-4 h-4 text-accent-400 mt-0.5 flex-shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export { DayCard };
