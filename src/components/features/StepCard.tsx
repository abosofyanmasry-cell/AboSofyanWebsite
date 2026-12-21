import React from 'react';

export interface StepCardProps {
  stepNumber: number;
  icon: React.ReactNode;
  title: string;
  description: string;
}

function StepCard({ stepNumber, icon, title, description }: StepCardProps) {
  return (
    <div className="group surface-card relative h-full overflow-hidden p-6 text-center">
      {/* رقم الخطوة كعلامة مائية */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 -top-5 select-none text-8xl font-black leading-none text-accent/10"
      >
        {stepNumber}
      </span>

      <span className="relative mx-auto mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-accent-600 to-accent-700 text-sm font-extrabold text-white shadow-[var(--shadow-accent)]">
        {stepNumber}
      </span>

      <span className="icon-tile relative mx-auto mb-4 h-16 w-16 [&>svg]:h-7 [&>svg]:w-7">{icon}</span>

      <p className="relative text-base font-extrabold text-text-primary mb-1.5">{title}</p>
      <p className="relative text-sm leading-relaxed text-text-secondary">{description}</p>
    </div>
  );
}

export { StepCard };
