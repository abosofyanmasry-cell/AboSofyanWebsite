// ============================================================
// /chat — صفحة الدردشات الموحّدة (المدرب + جروبات الدورات + الطلاب)
// ============================================================

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { ChatHub } from '@/components/chat/ChatHub';

export const metadata: Metadata = {
  title: 'الدردشات',
  robots: { index: false, follow: false },
};

export default function ChatPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={null}>
        <ChatHub />
      </Suspense>
    </ProtectedRoute>
  );
}
