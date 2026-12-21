'use client';

// ============================================================
// NotificationBell — جرس إشعارات داخل الموقع (بدون Push)
// بيعرض عدد الرسائل غير المقروءة، ودروب داون بأحدثها
// ============================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, MessageCircle } from 'lucide-react';
import { getMyNotifications, type NotificationItemDTO } from '@/actions/chat';
import { markCommentsSeen } from '@/actions/lesson-comments';

const POLL_INTERVAL_MS = 180000; // كل 3 دقائق (كان 30ث) — يُحدَّث فورًا عند العودة للتبويب

export function NotificationBell() {
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<NotificationItemDTO[]>([]);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    const data = await getMyNotifications();
    setCount(data.count);
    setItems(data.items);
  }, []);

  useEffect(() => {
    refresh();
    // لا نستعلم والتبويب مخفي، ونحدّث فور العودة إليه
    const tick = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const interval = setInterval(tick, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh]);

  // إغلاق الدروب داون عند الضغط بره
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            // عند فتح قائمة الإشعارات، سجّل أن طاقم الإشراف راجع التعليقات
            // الجديدة حتى يتصفّر عداد إشعارات التعليقات
            if (next) markCommentsSeen().then(refresh);
            return next;
          });
        }}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-text-secondary hover:text-accent hover:bg-glass-white-8 transition-colors shrink-0"
        aria-label="الإشعارات"
      >
        <Bell size={19} />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-[3px] rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          dir="rtl"
          className="fixed inset-x-2 top-[calc(var(--promo-h,0px)+68px)] md:absolute md:inset-x-auto md:top-auto md:left-0 md:mt-2 md:w-72 md:max-w-[85vw] bg-[var(--color-surface-glass)] border border-glass-white-15 rounded-[var(--radius-md)] shadow-xl overflow-hidden z-[700]"
        >
          <div className="px-4 py-2.5 border-b border-glass-white-10">
            <span className="text-sm font-semibold text-text-primary">الإشعارات</span>
          </div>

          {items.length === 0 ? (
            <p className="text-text-secondary text-sm text-center py-6 px-4">
              لا توجد إشعارات بعد
            </p>
          ) : (
            <ul className="max-h-80 overflow-y-auto thin-scrollbar divide-y divide-glass-white-10">
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-2.5 px-4 py-3 hover:bg-glass-white-6 transition-colors"
                  >
                    <MessageCircle size={16} className="text-accent shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text-primary truncate">{item.title}</p>
                      <p className="text-xs text-text-muted truncate mt-0.5">{item.subtitle}</p>
                    </div>
                    {/* نقطة خضراء = الإشعار لسه ماتشافش. الإشعارات المقروءة تفضل ظاهرة بدون نقطة */}
                    {!item.read && (
                      <span
                        className="mt-1.5 w-2 h-2 rounded-full bg-green-500 shrink-0"
                        aria-label="غير مقروء"
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
