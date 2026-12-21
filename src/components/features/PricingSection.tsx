'use client';

import type { ConsultationPlan } from '@/types';
import { PricingCard } from './PricingCard';
import { Reveal } from './Reveal';

export interface PricingSectionProps {
  plans: ConsultationPlan[];
  featuredPlanIndex?: number;
  onBook: (plan: ConsultationPlan) => void;
  hideHeading?: boolean;
}

function PricingSection({ plans, featuredPlanIndex, onBook, hideHeading = false }: PricingSectionProps) {
  if (!plans || plans.length === 0) return null;

  return (
    <section>
      {!hideHeading && (
        <h2 className="text-2xl font-bold text-center mb-8">اختر الباقة المناسبة لك</h2>
      )}
      {/* شبكة تتمركز تلقائيًا مهما كان عدد الباقات (1 أو 2 أو 3...) */}
      <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,300px),380px))] justify-center items-stretch gap-6 md:gap-8 max-w-6xl mx-auto pt-4">
        {plans.map((plan, index) => (
          <Reveal key={plan._id} delay={index * 0.1} y={36} className="h-full">
            <PricingCard plan={plan} isFeatured={index === featuredPlanIndex} onBook={onBook} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export { PricingSection };
