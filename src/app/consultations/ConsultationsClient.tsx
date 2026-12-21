// ============================================================
// ConsultationsClient — Interactive Pricing Section
// Handles the "onBook" callback to open WhatsApp with
// pre-filled consultation booking message.
// ============================================================

'use client';

import { useState } from 'react';
import { CalendarX } from 'lucide-react';
import type { ConsultationPlan } from '@/types';
import { PricingSection } from '@/components/features';
import { PaymentConfirmModal } from '@/components/features/PaymentConfirmModal';
import { getWhatsAppLink } from '@/lib/whatsapp';
import { formatPrice } from '@/lib/utils';

export interface ConsultationsClientProps {
  plans: ConsultationPlan[];
}

function ConsultationsClient({ plans }: ConsultationsClientProps) {
  const [selectedPlan, setSelectedPlan] = useState<ConsultationPlan | null>(null);

  const handleBook = (plan: ConsultationPlan) => {
    setSelectedPlan(plan);
  };

  const whatsappLink = selectedPlan
    ? getWhatsAppLink(
        `مرحباً، أود حجز استشارة:\n\nالباقة: ${selectedPlan.title}\nالمدة: ${selectedPlan.duration}\nالسعر: ${formatPrice(selectedPlan.price)}\n\nالرجاء تأكيد الموعد المتاح.`
      )
    : '';

  if (!plans || plans.length === 0) {
    return (
      <div className="surface-card mx-auto max-w-md p-10 text-center hover:!translate-y-0">
        <span className="icon-tile mx-auto mb-4 h-14 w-14">
          <CalendarX className="h-7 w-7" />
        </span>
        <p className="font-bold text-text-primary">لا توجد باقات متاحة حالياً</p>
        <p className="mt-1 text-sm text-text-muted">تابعنا قريباً — سنعلن عن المواعيد الجديدة</p>
      </div>
    );
  }

  return (
    <>
      <PricingSection
        plans={plans}
        featuredPlanIndex={0}
        onBook={handleBook}
        hideHeading
      />

      <PaymentConfirmModal
        isOpen={!!selectedPlan}
        onClose={() => setSelectedPlan(null)}
        amount={selectedPlan?.price ?? 0}
        whatsappLink={whatsappLink}
      />
    </>
  );
}

export { ConsultationsClient };
