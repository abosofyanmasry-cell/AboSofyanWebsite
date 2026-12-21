import { StepCard } from './StepCard';
import { Reveal } from './Reveal';

export interface HowItWorksSectionProps {
  steps: { icon: React.ReactNode; title: string; description: string }[];
  hideHeading?: boolean;
}

function HowItWorksSection({ steps, hideHeading = false }: HowItWorksSectionProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <section>
      {!hideHeading && (
        <h2 className="text-2xl font-bold text-center mb-8">كيف تعمل</h2>
      )}
      <div className="relative">
        {/* خط يربط الخطوات على الشاشات الكبيرة */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[12%] top-[2.9rem] hidden h-0.5 bg-gradient-to-l from-transparent via-[var(--accent-line)] to-transparent lg:block"
        />
        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <Reveal key={index} delay={index * 0.1} className="h-full">
              <StepCard
                stepNumber={index + 1}
                icon={step.icon}
                title={step.title}
                description={step.description}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export { HowItWorksSection };
