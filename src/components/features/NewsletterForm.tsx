'use client';

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button, Input } from '@/components/ui';

export interface NewsletterFormProps {
  onSubmit: (email: string) => void;
  state: 'idle' | 'submitting' | 'success' | 'error';
  errorMessage?: string;
}

function NewsletterForm({ onSubmit, state, errorMessage }: NewsletterFormProps) {
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (state === 'success') {
      setEmail('');
    }
  }, [state]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onSubmit(email.trim());
  };

  const isDisabled = state === 'submitting' || state === 'success';

  return (
    <form onSubmit={handleSubmit} className={cn('flex flex-col gap-2')}>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          type="email"
          placeholder="بريدك الإلكتروني"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isDisabled}
          className="flex-1"
        />
        <Button
          type="submit"
          variant="primary"
          disabled={isDisabled}
          loading={state === 'submitting'}
        >
          {state === 'submitting' ? 'جارٍ...' : 'اشترك'}
        </Button>
      </div>

      {state === 'success' && (
        <p className="text-sm text-success">تم الاشتراك بنجاح! 🎉</p>
      )}

      {state === 'error' && (
        <p className="text-sm text-error">
          {errorMessage || 'حدث خطأ، حاول مرة أخرى'}
        </p>
      )}
    </form>
  );
}

export { NewsletterForm };
