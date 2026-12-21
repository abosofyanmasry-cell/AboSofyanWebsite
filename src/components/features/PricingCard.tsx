import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/utils';
import type { ConsultationPlan } from '@/types';
import { Clock, Check, Crown, ArrowLeft, Video, MapPin, Layers, Users } from 'lucide-react';

export interface PricingCardProps {
  plan: ConsultationPlan;
  isFeatured?: boolean;
  onBook: (plan: ConsultationPlan) => void;
}

const TYPE_META: Record<ConsultationPlan['type'], { label: string; Icon: typeof Video }> = {
  online: { label: 'أونلاين', Icon: Video },
  offline: { label: 'حضوري', Icon: MapPin },
  full: { label: 'أونلاين + حضوري', Icon: Layers },
};

function PricingCard({ plan, isFeatured = false, onBook }: PricingCardProps) {
  const featured = isFeatured || plan.isPopular;
  const meta = TYPE_META[plan.type];

  // فصل الرقم عن رمز العملة
  const formattedPrice = formatPrice(plan.price);
  const lastSpaceIndex = formattedPrice.lastIndexOf(' ');
  const amount = lastSpaceIndex >= 0 ? formattedPrice.substring(0, lastSpaceIndex) : formattedPrice;
  const currencySymbol = lastSpaceIndex >= 0 ? formattedPrice.substring(lastSpaceIndex + 1) : '';

  return (
    <article
      data-featured={featured || undefined}
      className={cn(
        'group relative flex h-full flex-col rounded-[var(--radius-xl)] p-6 md:p-7 transition-all duration-500',
        'bg-[var(--color-bg-secondary)] border shadow-[var(--shadow-sm)]',
        'hover:-translate-y-2 hover:shadow-[var(--shadow-card-lg)]',
        featured
          ? 'border-accent/60 ring-2 ring-accent/30 shadow-[var(--shadow-accent)] md:-mt-3 md:mb-0'
          : 'border-glass-white-10 hover:border-[var(--accent-line)]'
      )}
    >
      {/* خط علوي متدرج */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-6 top-0 h-1 rounded-b-full bg-gradient-to-l from-accent-500 via-accent-300 to-navy-400',
          featured ? 'opacity-100' : 'opacity-0 transition-opacity duration-500 group-hover:opacity-100'
        )}
      />

      {featured && (
        <span className="absolute -top-3.5 right-6 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-accent-600 to-accent-700 px-3.5 py-1 text-xs font-extrabold text-white shadow-lg">
          <Crown className="h-3.5 w-3.5" />
          الأكثر طلباً
        </span>
      )}

      {/* العنوان + الوسوم */}
      <div className="mt-1">
        <h3 className="text-xl md:text-2xl font-extrabold text-text-primary leading-snug">{plan.title}</h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-glass-white-10 bg-glass-white-4 px-3 py-1 text-xs font-semibold text-text-secondary">
            <Clock className="h-3.5 w-3.5" />
            {plan.duration}
          </span>
          {meta && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-accent-text">
              <meta.Icon className="h-3.5 w-3.5" />
              {meta.label}
            </span>
          )}
        </div>
      </div>

      {/* السعر */}
      <div className="mt-6 flex items-end gap-1.5">
        <span className="text-5xl font-black leading-none text-text-primary tabular-nums">{amount}</span>
        <span className="pb-1 text-base font-bold text-accent-text">{currencySymbol}</span>
        <span className="pb-1 mr-1 text-xs text-text-muted">/ للجلسة</span>
      </div>

      {plan.description && (
        <p className="mt-4 text-sm leading-relaxed text-text-secondary">{plan.description}</p>
      )}

      <div className="my-5 h-px bg-gradient-to-l from-transparent via-glass-white-15 to-transparent" />

      {/* مناسبة لـ */}
      {plan.idealFor && plan.idealFor.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-text-primary">
            <Users className="h-4 w-4 text-accent-text" />
            مناسبة لـ
          </p>
          <ul className="flex flex-wrap gap-2">
            {plan.idealFor.map((item, i) => (
              <li
                key={i}
                className="rounded-full bg-glass-white-6 px-3 py-1 text-xs font-medium text-text-secondary"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* المميزات */}
      {plan.features && plan.features.length > 0 && (
        <ul className="mb-7 space-y-3">
          {plan.features.map((feature, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-text-primary">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft-2)] text-accent-text">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              <span className="leading-relaxed">{feature}</span>
            </li>
          ))}
        </ul>
      )}

      {/* زر الحجز — يثبت أسفل البطاقة */}
      <button
        type="button"
        onClick={() => onBook(plan)}
        className={cn(
          'btn-shine group/btn mt-auto inline-flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] text-base font-bold transition-all duration-300 active:scale-[0.98]',
          featured
            ? 'bg-gradient-to-br from-accent-600 to-accent-700 text-white hover:shadow-[var(--shadow-accent)]'
            : 'border-2 border-[var(--color-accent-text)] text-accent-text hover:bg-accent-solid hover:text-white'
        )}
      >
        احجز الآن
        <ArrowLeft className="h-4 w-4 transition-transform duration-300 group-hover/btn:-translate-x-1.5" />
      </button>
    </article>
  );
}

export { PricingCard };
