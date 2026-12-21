// ============================================================
// ProtectedRoute — Redirects unauthenticated users to home
// Shows glass skeleton while session is loading
// ============================================================

'use client';

import React, { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/Skeleton';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, router]);

  // Loading state — glass skeleton dashboard layout
  if (status === 'loading') {
    return (
      <main className="section py-12">
        <div className="container max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <Skeleton variant="text" className="h-8 w-48 mx-auto mb-2" />
            <Skeleton variant="text" className="h-4 w-64 mx-auto" />
          </div>
          <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 space-y-4">
            <div className="flex items-center gap-4 mb-6">
              <Skeleton variant="circular" className="w-20 h-20" />
              <Skeleton variant="text" className="h-8 w-32" />
            </div>
            <Skeleton variant="text" className="h-10 w-full" />
            <Skeleton variant="text" className="h-10 w-full" />
            <Skeleton variant="text" className="h-10 w-full" />
            <Skeleton variant="text" className="h-10 w-full" />
            <Skeleton variant="text" className="h-12 w-full mt-4" />
          </div>
        </div>
      </main>
    );
  }

  // Unauthenticated — render nothing while redirect happens
  if (status === 'unauthenticated') {
    return null;
  }

  // Authenticated — render children
  return <>{children}</>;
}
