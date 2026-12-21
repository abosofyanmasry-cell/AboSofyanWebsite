'use client';

// ============================================================
// ForwardDialog — اختيار محادثة (أو أكثر) لإعادة توجيه رسالة إليها
// ============================================================

import { useEffect, useMemo, useState } from 'react';
import { Search, X, Loader2, Check, Forward } from 'lucide-react';
import { getForwardTargets } from '@/actions/chat-hub';
import type { ForwardTargetDTO } from '@/types/chat';
import { cn } from '@/lib/utils';
import { ChatAvatar } from './ChatAvatar';

interface ForwardDialogProps {
  preview: string;
  onClose: () => void;
  /** يُرجع true عند نجاح الإرسال لكل الوجهات */
  onSend: (keys: string[]) => Promise<boolean>;
}

export function ForwardDialog({ preview, onClose, onSend }: ForwardDialogProps) {
  const [targets, setTargets] = useState<ForwardTargetDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    getForwardTargets()
      .then(setTargets)
      .finally(() => setLoading(false));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return targets.filter((t) => !query || t.title.toLowerCase().includes(query));
  }, [targets, q]);

  const toggle = (key: string) =>
    setSelected((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : cur.length >= 5 ? cur : [...cur, key]));

  const send = async () => {
    if (selected.length === 0 || sending) return;
    setSending(true);
    const ok = await onSend(selected);
    setSending(false);
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-[600] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="إعادة توجيه الرسالة">
      <button type="button" aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div className="relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-[var(--radius-lg)] border border-glass-white-15 bg-[var(--color-bg-secondary)] shadow-2xl sm:max-w-md sm:rounded-[var(--radius-lg)]">
        <div className="flex items-center gap-2 border-b border-glass-white-10 px-4 py-3">
          <Forward size={18} className="text-accent-text" />
          <p className="flex-1 text-base font-bold text-text-primary">إعادة توجيه إلى...</p>
          <button type="button" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-text-primary" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <p className="truncate border-b border-glass-white-10 bg-glass-white-4 px-4 py-2 text-xs text-text-secondary">{preview}</p>

        <div className="relative border-b border-glass-white-10 p-3">
          <Search size={16} className="pointer-events-none absolute start-6 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في المحادثات..."
            className="h-11 w-full rounded-full border border-glass-white-15 bg-[var(--color-bg-default)] ps-10 pe-4 text-base text-text-primary placeholder-text-muted focus:border-accent focus:outline-none sm:text-sm"
          />
        </div>

        <div className="min-h-[180px] flex-1 overflow-y-auto thin-scrollbar">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-text-secondary">
              <Loader2 size={15} className="animate-spin" /> جاري التحميل...
            </p>
          ) : list.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-text-secondary">لا توجد محادثات متاحة</p>
          ) : (
            <ul className="divide-y divide-glass-white-10">
              {list.map((t) => {
                const on = selected.includes(t.key);
                return (
                  <li key={t.key}>
                    <button type="button" onClick={() => toggle(t.key)} className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-glass-white-6">
                      <ChatAvatar name={t.title} src={t.avatar} size={40} variant={t.kind === 'group' ? 'group' : t.kind === 'trainer' ? 'trainer' : 'user'} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-text-primary">{t.title}</span>
                        <span className="block text-[11px] text-text-muted">
                          {t.kind === 'group' ? 'جروب' : t.kind === 'trainer' ? 'المدرب' : 'محادثة خاصة'}
                        </span>
                      </span>
                      <span className={cn('flex h-6 w-6 items-center justify-center rounded-full border', on ? 'border-accent bg-accent-500 text-white' : 'border-glass-white-15')}>
                        {on && <Check size={14} />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-glass-white-10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <span className="flex-1 text-xs text-text-muted">{selected.length > 0 ? `${selected.length} محادثة محددة (حتى 5)` : 'اختر محادثة واحدة على الأقل'}</span>
          <button
            type="button"
            onClick={send}
            disabled={selected.length === 0 || sending}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-accent-500 px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-600 disabled:bg-glass-white-8 disabled:text-text-disabled"
          >
            {sending ? <Loader2 size={15} className="animate-spin" /> : <Forward size={15} />} إرسال
          </button>
        </div>
      </div>
    </div>
  );
}
