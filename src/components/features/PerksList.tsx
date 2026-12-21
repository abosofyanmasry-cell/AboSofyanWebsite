import { Check } from 'lucide-react';

export interface PerksListProps {
  items: string[];
  title?: string;
}

function PerksList({ items, title }: PerksListProps) {
  if (!items || items.length === 0) return null;

  return (
    <div>
      {title && <p className="text-lg font-semibold text-text-primary mb-4">{title}</p>}
      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={index} className="flex items-start gap-3">
            <Check className="w-5 h-5 text-accent-400 mt-0.5 flex-shrink-0" />
            <span className="text-base text-text-primary">{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export { PerksList };
