// ============================================================
// FoundersRegistrationSection — Registration Form with
// WhatsApp redirect on submit.
// ============================================================

'use client';

import { useState, useCallback } from 'react';
import { FoundersRegistrationForm } from '@/components/features';
import { getWhatsAppLink } from '@/lib/whatsapp';

function FoundersRegistrationSection() {
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = useCallback(
    (data: {
      name: string;
      email: string;
      phone: string;
      company: string;
      experience: string;
      message: string;
    }) => {
      // Basic validation
      const newErrors: Record<string, string> = {};
      if (!data.name || data.name.length < 2) newErrors.name = 'الاسم مطلوب';
      if (!data.email || !data.email.includes('@')) newErrors.email = 'البريد الإلكتروني غير صحيح';
      if (!data.phone || data.phone.length < 8) newErrors.phone = 'رقم الهاتف مطلوب';
      if (!data.company) newErrors.company = 'اسم الشركة مطلوب';

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        return;
      }

      setErrors({});
      setState('submitting');

      // Simulate submission delay then redirect to WhatsApp
      setTimeout(() => {
        const message = `مرحباً، أرغب في التسجيل في برنامج For Founders:\n\nالاسم: ${data.name}\nالبريد الإلكتروني: ${data.email}\nرقم الهاتف: ${data.phone}\nالشركة: ${data.company}\n\nأود تأكيد تسجيلي في البرنامج.`;
        window.open(getWhatsAppLink(message), '_blank');
        setState('success');
      }, 800);
    },
    []
  );

  return (
    <FoundersRegistrationForm
      onSubmit={handleSubmit}
      state={state}
      errors={errors}
    />
  );
}

export { FoundersRegistrationSection };
