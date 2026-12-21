export interface OutcomeItem {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export interface OutcomesGridProps {
  items: OutcomeItem[];
}

function OutcomesGrid({ items }: OutcomesGridProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item, index) => (
        <div
          key={index}
          className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-5 text-center"
        >
          <div className="text-accent-400 w-8 h-8 mx-auto mb-3 flex items-center justify-center">
            {item.icon}
          </div>
          <p className="text-base font-semibold text-text-primary mb-1">{item.title}</p>
          <p className="text-sm text-text-secondary">{item.description}</p>
        </div>
      ))}
    </div>
  );
}

export { OutcomesGrid };
