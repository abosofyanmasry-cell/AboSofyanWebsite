import { Reveal } from './Reveal';

export interface TrustBadgeItem {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export interface TrustBadgesSectionProps {
  items: TrustBadgeItem[];
}

const NUMBERS = ['٠١', '٠٢', '٠٣', '٠٤', '٠٥', '٠٦'];

function TrustBadgesSection({ items }: TrustBadgesSectionProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-7">
      {items.map((item, index) => (
        <Reveal key={index} delay={index * 0.1} className="h-full">
          <div className="group surface-card spotlight h-full overflow-hidden p-7 md:p-8">
            {/* رقم تزييني */}
            <span className="pointer-events-none absolute left-5 top-2 select-none text-7xl font-black text-accent-500/[0.07] transition-all duration-500 group-hover:text-accent-500/20 group-hover:-translate-y-1">
              {NUMBERS[index] ?? ''}
            </span>
            {/* توهج الزاوية */}
            <span className="pointer-events-none absolute -right-14 -bottom-14 h-40 w-40 rounded-full bg-accent-500/10 blur-3xl opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

            <div className="icon-tile relative mb-6 h-16 w-16">{item.icon}</div>

            <p className="relative text-xl font-extrabold text-text-primary mb-2.5 transition-colors group-hover:text-accent-600">
              {item.title}
            </p>
            <p className="relative text-[0.95rem] leading-loose text-text-secondary">{item.description}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export { TrustBadgesSection };
