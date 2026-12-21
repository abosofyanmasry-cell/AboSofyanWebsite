'use client';

// شاشة الصيانة: تغطي الصفحة كاملة (تخفي الهيدر والفوتر) وتعرض رسالة المدير كنص عادي فقط.
// رابط «دخول المدير» صغير في الأسفل حتى يستطيع المدير تسجيل الدخول وإيقاف الصيانة.

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Wrench } from 'lucide-react';
import { useAuthUIStore } from '@/store/auth-ui';

export function MaintenanceScreen({ message }: { message: string }) {
  const router = useRouter();
  const { status } = useSession();
  const openLoginModal = useAuthUIStore((s) => s.openLoginModal);

  useEffect(() => {
    (window as unknown as { __MAINTENANCE__?: boolean }).__MAINTENANCE__ = true;
    return () => {
      (window as unknown as { __MAINTENANCE__?: boolean }).__MAINTENANCE__ = false;
    };
  }, []);

  const handleAdmin = () => {
    if (status === 'authenticated') router.push('/admin');
    else openLoginModal();
  };

  return (
    <div
      className="fixed inset-0 z-[350] flex flex-col items-center justify-center overflow-y-auto bg-[var(--color-bg-default)] px-6 py-10 text-center"
      role="main"
    >
      <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-accent/15 text-accent">
        <Wrench size={36} />
      </div>
      <p className="max-w-xl whitespace-pre-wrap break-words text-lg font-semibold leading-loose text-text-primary md:text-xl">
        {message}
      </p>
      <button
        type="button"
        onClick={handleAdmin}
        className="mt-12 text-xs text-text-muted underline-offset-4 hover:text-text-secondary hover:underline"
      >
        دخول المدير
      </button>
    </div>
  );
}
