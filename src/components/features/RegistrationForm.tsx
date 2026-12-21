'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button, Input, Checkbox } from '@/components/ui';
import { useAuthUIStore } from '@/store/auth-ui';

export interface RegistrationFormProps {
  onSubmit: (data: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    agreeTerms: boolean;
  }) => void;
  onGoogleClick?: () => void;
  state: 'idle' | 'submitting' | 'success' | 'error';
  errors?: Record<string, string>;
  errorMessage?: string;
}

function RegistrationForm({ onSubmit, onGoogleClick, state, errors, errorMessage }: RegistrationFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ name, email, password, confirmPassword, agreeTerms });
  };

  const { openLoginModal } = useAuthUIStore();
  const allDisabled = state === 'success';

  const buttonLabel = () => {
    switch (state) {
      case 'success':
        return '✓ تم التسجيل';
      case 'error':
        return 'إعادة المحاولة';
      default:
        return 'إنشاء حساب';
    }
  };

  return (
    <div
      className={cn(
        'bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl',
        'rounded-[var(--radius-lg)] p-6 max-w-lg mx-auto'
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
          name="password"
          label="كلمة المرور"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors?.password}
          disabled={allDisabled}
        />
        <Input
          name="confirmPassword"
          label="تأكيد كلمة المرور"
          type="password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors?.confirmPassword}
          disabled={allDisabled}
        />
        <Checkbox
          name="agreeTerms"
          label="أوافق على الشروط والأحكام"
          required
          checked={agreeTerms}
          onChange={(e) => setAgreeTerms(e.target.checked)}
          error={errors?.agreeTerms}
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

      {onGoogleClick && (
        <>
          <div className="flex items-center gap-3 my-4">
            <span className="flex-1 h-px bg-[var(--color-surface-glass)]" />
            <span className="text-xs text-text-secondary">أو</span>
            <span className="flex-1 h-px bg-[var(--color-surface-glass)]" />
          </div>
          <button
            type="button"
            onClick={onGoogleClick}
            disabled={allDisabled}
            className="w-full flex items-center justify-center gap-2 rounded-[var(--radius-md)] border border-glass-white-15 bg-bg-secondary text-text-primary text-sm py-2.5 hover:bg-glass-white-6 transition-colors disabled:opacity-50"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.94v2.33A9 9 0 0 0 9 18z" />
              <path fill="#FBBC05" d="M3.95 10.7A5.4 5.4 0 0 1 3.68 9c0-.59.1-1.17.27-1.7V4.97H.94A9 9 0 0 0 0 9c0 1.45.35 2.83.94 4.03l3.01-2.33z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .94 4.97l3.01 2.33C4.66 5.17 6.65 3.58 9 3.58z" />
            </svg>
            التسجيل عبر جوجل
          </button>
        </>
      )}

      <p className="text-sm text-center mt-4 text-text-secondary">
        لديك حساب؟{' '}
        <button
          type="button"
          onClick={openLoginModal}
          className="text-accent hover:underline bg-transparent border-none p-0 inline cursor-pointer"
        >
          سجل الدخول
        </button>
      </p>
    </div>
  );
}

export { RegistrationForm };
