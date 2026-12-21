'use client';

// يخفي أبناءه (الفوتر وزر واتساب) في صفحة /chat لتأخذ الدردشة الشاشة كاملة
import { usePathname } from 'next/navigation';

export function HideOnChat({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  if (pathname === '/chat' || pathname.startsWith('/chat/')) return null;
  return <>{children}</>;
}
