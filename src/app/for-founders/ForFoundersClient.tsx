// ============================================================
// ForFoundersClient — Interactive Pricing Section
// Handles the "onBook" callback to open WhatsApp with
// pre-filled program booking message.
// ============================================================

'use client';

import { useCallback } from 'react';
import type { ConsultationPlan } from '@/types';
import { PricingSection } from '@/components/features';
import { getWhatsAppLink } from '@/lib/whatsapp';
import { formatPrice } from '@/lib/utils';

export interface ForFoundersClientProps {
  plans: ConsultationPlan[];
}

function ForFoundersClient({ plans }: ForFoundersClientProps) {
  const handleBook = useCallback((plan: ConsultationPlan) => {
    const message = `مرحباً، أرغب في التسجيل في برنامج For Founders:\n\nالباقة: ${plan.title}\nالسعر: ${formatPrice(plan.price)}\n\nأود معرفة التفاصيل الكاملة والتسجيل.`;
    window.open(getWhatsAppLink(message), '_blank');
  }, []);

  if (!plans || plans.length === 0) return null;

  return (
    <PricingSection
      plans={plans}
      featuredPlanIndex={1}
      onBook={handleBook}
      hideHeading
    />
  );
}

export { ForFoundersClient };
