'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { RegistrationForm } from '@/components/features/RegistrationForm';
import { signIn } from 'next-auth/react';
import { registerUser, type RegisterFormState } from '@/actions/auth';

export default function StudentRegistrationPage() {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = useCallback(
    async (data: {
      name: string;
      email: string;
      password: string;
      confirmPassword: string;
      agreeTerms: boolean;
    }) => {
      setState('submitting');
      setErrorMessage(undefined);
      setErrors({});

      const formData = new FormData();
      formData.append('fullName', data.name);
      formData.append('email', data.email);
      formData.append('password', data.password);
      formData.append('confirmPassword', data.confirmPassword);
      formData.append('agreeTerms', data.agreeTerms ? 'on' : 'off');

      const result: RegisterFormState = await registerUser(null, formData);

      if (!result.success) {
        if (result.error) {
          setErrorMessage(result.error);
        }
        if (result.errors) {
          const flat: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(result.errors)) {
            if (msgs?.length) flat[key] = msgs[0];
          }
          setErrors(flat);
        }
        setState('error');
        return;
      }

      // Auto-login after successful registration
      const signInResult = await signIn('credentials', {
        email: data.email,
        password: data.password,
        redirect: false,
      });

      if (signInResult?.error) {
        console.log('Registration succeeded, auto-login failed');
      }

      setState('success');

      setTimeout(() => {
        router.push('/');
        router.refresh();
      }, 1500);
    },
    [router]
  );

  const handleGoogleClick = useCallback(() => {
    signIn('google', { callbackUrl: '/dashboard' });
  }, []);

  return (
    <main className="section py-12">
      <div className="container max-w-lg mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-text-primary mb-2">تسجيل طالب جديد</h1>
          <p className="text-text-secondary">أنشئ حسابك للوصول إلى الدورات والخدمات</p>
        </div>

        <RegistrationForm
          onSubmit={handleSubmit}
          onGoogleClick={handleGoogleClick}
          state={state}
          errors={errors}
          errorMessage={errorMessage}
        />
      </div>
    </main>
  );
}
