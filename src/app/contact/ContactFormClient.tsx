// ============================================================
// ContactFormClient — Wraps ContactForm with WhatsApp redirect
// on submission. Form data is formatted into a message and
// opened in WhatsApp.
// ============================================================

'use client';

import { useState, useCallback } from 'react';
import { ContactForm } from '@/components/features';
import { getWhatsAppLink } from '@/lib/whatsapp';

function ContactFormClient() {
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  const handleSubmit = useCallback(
    (data: {
      name: string;
      email: string;
      phone: string;
      subject: string;
      message: string;
    }) => {
      const lines = [
        `الاسم: ${data.name}`,
        data.email ? `البريد الإلكتروني: ${data.email}` : null,
        data.phone ? `رقم الهاتف: ${data.phone}` : null,
        `الموضوع: ${data.subject}`,
        '',
        data.message,
      ].filter(Boolean);

      const formatted = `مرحباً، أرغب بالتواصل معكم:\n\n${lines.join('\n')}`;
      const url = getWhatsAppLink(formatted);
      window.open(url, '_blank');
      setState('success');
    },
    []
  );

  return (
    <>
      <h2 className="text-xl font-bold text-text-primary mb-6">أرسل لنا رسالة</h2>
      <ContactForm onSubmit={handleSubmit} state={state} />
    </>
  );
}

export { ContactFormClient };
