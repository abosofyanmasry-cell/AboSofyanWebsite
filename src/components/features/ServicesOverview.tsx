import { ServiceBlock } from './ServiceBlock';
import { SectionHead } from './SectionHead';
import { Reveal } from './Reveal';
import { cn } from '@/lib/utils';

export interface ServicesOverviewProps {
  services: {
    icon: React.ReactNode;
    title: string;
    description: string;
    ctaLabel?: string;
    ctaHref?: string;
    isComingSoon?: boolean;
  }[];
  /** Optional section title — overrides the default "خدماتنا" heading */
  title?: string;
  /** Optional section description shown below the title */
  description?: string;
}

function ServicesOverview({ services, title, description }: ServicesOverviewProps) {
  if (!services || services.length === 0) return null;

  return (
    <section className="section section-alt">
      <div className="container">
        <SectionHead kicker="ما نقدمه" title={title || 'خدماتنا'} description={description} />

        <div
          className={cn(
            'grid grid-cols-1 gap-6 mx-auto',
            services.length === 1 && 'max-w-md',
            services.length === 2 && 'md:grid-cols-2 max-w-4xl',
            services.length >= 3 && 'md:grid-cols-2 lg:grid-cols-3'
          )}
        >
          {services.map((service, index) => (
            <Reveal key={index} delay={index * 0.1} className="h-full">
              <ServiceBlock
                icon={service.icon}
                title={service.title}
                description={service.description}
                ctaLabel={service.ctaLabel}
                ctaHref={service.ctaHref}
                isComingSoon={service.isComingSoon}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export { ServicesOverview };
