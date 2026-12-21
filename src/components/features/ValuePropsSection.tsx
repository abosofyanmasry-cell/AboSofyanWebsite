import { ValuePropsCard } from './ValuePropsCard';
import { Reveal } from './Reveal';

export interface ValuePropsSectionProps {
  items: { icon: React.ReactNode; title: string; description: string }[];
}

function ValuePropsSection({ items }: ValuePropsSectionProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {items.map((item, index) => (
        <Reveal key={index} delay={index * 0.1} className="h-full">
          <ValuePropsCard icon={item.icon} title={item.title} description={item.description} />
        </Reveal>
      ))}
    </div>
  );
}

export { ValuePropsSection };
