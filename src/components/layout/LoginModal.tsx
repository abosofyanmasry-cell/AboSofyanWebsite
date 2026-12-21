// ============================================================
// LoginModal — LoginForm wrapped in Modal with Auth.js signIn
// ============================================================

'use client';

import React, { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Modal } from '@/components/ui/Modal';
import { LoginForm } from '@/components/features/LoginForm';
import { useAuthUIStore } from '@/store/auth-ui';

export function LoginModal() {
  const { isLoginModalOpen, closeLoginModal } = useAuthUIStore();
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | undefined>();

  const handleSubmit = useCallback(
    async (data: { email: string; password: string }) => {
      setState('submitting');
      setErrorMessage(undefined);

      try {
        const result = await signIn('credentials', {
          email: data.email,
          password: data.password,
          redirect: false,
        });

        if (result?.error) {
          setState('error');
          setErrorMessage('البريد الإلكتروني أو كلمة المرور غير صحيحة');
        } else {
          // Success — close modal
          closeLoginModal();
          router.refresh();
        }
      } catch {
        setState('error');
        setErrorMessage('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
      }
    },
    [closeLoginModal, router]
  );

  const handleGoogleClick = useCallback(() => {
    signIn('google', { callbackUrl: '/dashboard' });
  }, []);

  const handleRegisterClick = useCallback(() => {
    closeLoginModal();
    router.push('/student-registration');
  }, [closeLoginModal, router]);

  const handleClose = useCallback(() => {
    closeLoginModal();
    // Reset state for next open
    setTimeout(() => {
      setState('idle');
      setErrorMessage(undefined);
    }, 300);
  }, [closeLoginModal]);

  return (
    <Modal
      isOpen={isLoginModalOpen}
      onClose={handleClose}
      size="sm"
      title="تسجيل الدخول"
    >
      <LoginForm
        onSubmit={handleSubmit}
        onGoogleClick={handleGoogleClick}
        state={state}
        errorMessage={errorMessage}
        onRegisterClick={handleRegisterClick}
      />
    </Modal>
  );
}
