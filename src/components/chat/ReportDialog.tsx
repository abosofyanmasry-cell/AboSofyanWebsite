'use client';

// ============================================================
// ReportDialog — الإبلاغ عن رسالة (يصل للمدير في لوحته وجرس إشعاراته)
// ============================================================

import { useEffect, useState } from 'react';
import { X, Flag, Loader2 } from 'lucide-react';
import { REPORT_REASON_LABELS, type ChatReportReason } from '@/types/chat';
import { cn } from '@/lib/utils';

interface ReportDialogProps {
  senderName: string;
  preview: string;
  onClose: () => void;
  /** يُرجع true عند نجاح الإرسال */
  onSubmit: (reason: ChatReportReason, note: string) => Promise<boolean>;
}

export function ReportDialog({ senderName, preview, onClose, onSubmit }: ReportDialogProps) {
  const [reason, setReason] = useState<ChatReportReason>('abuse');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async () => {
    if (sending) return;
    setSending(true);
    const ok = await onSubmit(reason, note.trim());
    setSending(false);
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-[600] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="إبلاغ عن رسالة">
      <button type="button" aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div className="relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[var(--radius-lg)] border border-glass-white-15 bg-[var(--color-bg-secondary)] shadow-2xl sm:max-w-md sm:rounded-[var(--radius-lg)]">
        <div className="flex items-center gap-2 border-b border-glass-white-10 px-4 py-3">
          <Flag size={18} className="text-error" />
          <p className="flex-1 text-base font-bold text-text-primary">الإبلاغ عن رسالة</p>
          <button type="button" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-text-primary" aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto p-4">
          <div className="rounded-[var(--radius-md)] border border-glass-white-10 bg-glass-white-4 px-3 py-2">
            <p className="text-[11px] font-bold text-accent-text">{senderName}</p>
            <p className="line-clamp-3 text-xs text-text-secondary" dir="auto">{preview}</p>
          </div>

          <fieldset className="space-y-1.5">
            <legend className="mb-1 text-sm font-semibold text-text-primary">سبب البلاغ</legend>
            {(Object.keys(REPORT_REASON_LABELS) as ChatReportReason[]).map((r) => (
              <label
                key={r}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 text-sm transition-colors',
                  reason === r ? 'border-accent bg-accent/10 text-text-primary' : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6'
                )}
              >
                <input type="radio" name="report-reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[var(--color-accent)]" />
                {REPORT_REASON_LABELS[r]}
              </label>
            ))}
          </fieldset>

          <div>
            <label htmlFor="report-note" className="mb-1 block text-sm font-semibold text-text-primary">
              تفاصيل إضافية <span className="font-normal text-text-muted">(اختياري)</span>
            </label>
            <textarea
              id="report-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              className="w-full resize-none rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 py-2 text-base text-text-primary placeholder-text-muted focus:border-accent focus:outline-none sm:text-sm"
              placeholder="اكتب ما تريد إخبار المدير به..."
            />
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-glass-white-10 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} className="h-10 flex-1 rounded-full border border-glass-white-15 text-sm font-semibold text-text-secondary hover:bg-glass-white-6">
            إلغاء
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={sending}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-error text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {sending ? <Loader2 size={15} className="animate-spin" /> : <Flag size={15} />} إرسال البلاغ
          </button>
        </div>
      </div>
    </div>
  );
}
