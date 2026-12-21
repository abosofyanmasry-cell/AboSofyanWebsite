'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button, Input, Textarea } from '@/components/ui';

export interface ContactFormProps {
  onSubmit: (data: {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) => void;
  state: 'idle' | 'submitting' | 'success' | 'error';
  errors?: Record<string, string>;
  errorMessage?: string;
}

function ContactForm({ onSubmit, state, errors, errorMessage }: ContactFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, phone, subject, message });
  };

  const allDisabled = state === 'success';

  const buttonLabel = () => {
    switch (state) {
      case 'submitting':
        return 'جارٍ الإرسال...';
      case 'success':
        return '✓ تم الإرسال';
      case 'error':
        return 'إعادة المحاولة';
      default:
        return 'إرسال الرسالة';
    }
  };

  return (
    <div
      className={cn(
        'bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl',
        'rounded-[var(--radius-lg)] p-6'
      )}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          name="name"
          label="الاسم الكامل"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors?.name}
          disabled={allDisabled}
        />
        <Input
          name="email"
          label="البريد الإلكتروني"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors?.email}
          disabled={allDisabled}
        />
        <Input
          name="phone"
          label="رقم الهاتف"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors?.phone}
          disabled={allDisabled}
        />
        <Input
          name="subject"
          label="الموضوع"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          error={errors?.subject}
          disabled={allDisabled}
        />
        <Textarea
          name="message"
          label="الرسالة"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          error={errors?.message}
          disabled={allDisabled}
        />

        {state === 'error' && errorMessage && (
          <div className="p-3 rounded-md bg-error/10 border border-error/20 text-sm text-error">
            {errorMessage}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className={cn(
            'w-full',
            state === 'success' && 'bg-success/20 text-success border-success/30'
          )}
          disabled={state === 'success' || state === 'submitting'}
          loading={state === 'submitting'}
        >
          {buttonLabel()}
        </Button>
      </form>
    </div>
  );
}

export { ContactForm };
