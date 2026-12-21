'use client';

// ============================================================
// ChatHeaderButton — أيقونة الدردشات في الهيدر (رابط مباشر لكل المحادثات)
// تعرض شارة بعدد الرسائل غير المقروءة (مدرب + جروبات + طلاب)
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessagesSquare } from 'lucide-react';
import { getChatBadge } from '@/actions/chat-hub';
import { cn } from '@/lib/utils';

const POLL_INTERVAL_MS = 180000; // كل 3 دقائق (كان 45ث) — يُحدَّث فورًا عند التنقل أو العودة للتبويب

/** حالة الدردشات (العدّاد + الرابط) — تُستخدم في قائمة الحساب وفي الزر القديم */
export function useChatBadge(enabled = true) {
  const pathname = usePathname() || '';
  const [badge, setBadge] = useState<{ total: number; isTrainer: boolean }>({ total: 0, isTrainer: false });

  const refresh = useCallback(async () => {
    try {
      setBadge(await getChatBadge());
    } catch {
      /* تجاهل أخطاء الشبكة المؤقتة */
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    refresh();
    const tick = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const interval = setInterval(tick, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh, enabled]);

  // عند التنقل (مثلاً بعد قراءة محادثة) نحدّث العدّاد فورًا
  useEffect(() => {
    if (enabled) refresh();
  }, [pathname, refresh, enabled]);

  // المدرب يذهب مباشرة لصندوق رسائل الطلاب في لوحة المدير
  const href = badge.isTrainer ? '/admin/messages' : '/chat';
  const active = badge.isTrainer
    ? pathname.startsWith('/admin/messages') || pathname.startsWith('/admin/groups')
    : pathname.startsWith('/chat');

  return { badge, href, active };
}

export function ChatHeaderButton() {
  const { badge, href, active } = useChatBadge();

  return (
    <Link
      href={href}
      aria-label={badge.total > 0 ? `الدردشات — ${badge.total} رسالة غير مقروءة` : 'الدردشات'}
      title="الدردشات"
      className={cn(
        'relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-glass-white-8 hover:text-accent',
        active ? 'bg-glass-white-8 text-accent' : 'text-text-secondary'
      )}
    >
      <MessagesSquare size={19} />
      {badge.total > 0 && (
        <span className="absolute -top-0.5 -end-0.5 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-accent px-[3px] text-[10px] font-bold leading-none text-white">
          {badge.total > 9 ? '9+' : badge.total}
        </span>
      )}
    </Link>
  );
}
