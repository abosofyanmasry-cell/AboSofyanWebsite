'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button, Input, Textarea } from '@/components/ui';

export interface FoundersRegistrationFormProps {
  onSubmit: (data: {
    name: string;
    email: string;
    phone: string;
    company: string;
    experience: string;
    message: string;
  }) => void;
  state: 'idle' | 'submitting' | 'success' | 'error';
  errors?: Record<string, string>;
  errorMessage?: string;
}

function FoundersRegistrationForm({
  onSubmit,
  state,
  errors,
  errorMessage,
}: FoundersRegistrationFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [experience, setExperience] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, phone, company, experience, message });
  };

  const allDisabled = state === 'success';

  const buttonLabel = () => {
    switch (state) {
      case 'submitting':
        return 'جارٍ...';
      case 'success':
        return '✓ تم التسجيل';
      case 'error':
        return 'إعادة المحاولة';
      default:
        return 'سجل الآن via WhatsApp';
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
          label="رقم الجوال"
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={errors?.phone}
          disabled={allDisabled}
        />
        <Input
          name="company"
          label="الشركة"
          required
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          error={errors?.company}
          disabled={allDisabled}
        />
        <Input
          name="experience"
          label="سنوات الخبرة"
          type="text"
          required
          value={experience}
          onChange={(e) => setExperience(e.target.value)}
          error={errors?.experience}
          disabled={allDisabled}
        />
        <Textarea
          name="message"
          label="رسالة قصيرة"
          rows={3}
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

        <p className="text-xs text-text-muted text-center mt-2">
          سيتم تحويلك إلى واتساب لتأكيد التسجيل
        </p>
      </form>
    </div>
  );
}

export { FoundersRegistrationForm };
