import React from 'react';

export interface ValuePropsCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function ValuePropsCard({ icon, title, description }: ValuePropsCardProps) {
  return (
    <div className="group surface-card h-full p-6 md:p-7">
      <span className="icon-tile mb-5 h-14 w-14 [&>svg]:h-7 [&>svg]:w-7">{icon}</span>
      <p className="text-lg font-extrabold text-text-primary">{title}</p>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{description}</p>
    </div>
  );
}

export { ValuePropsCard };
