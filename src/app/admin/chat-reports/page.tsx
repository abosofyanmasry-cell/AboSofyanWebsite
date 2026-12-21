'use client';

// ============================================================
// Admin Chat Reports — بلاغات الطلاب عن رسائل الدردشة
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Flag, Trash2, UserMinus, Check, X, ExternalLink, FileText, Loader2 } from 'lucide-react';
import {
  getChatReports,
  setChatReportStatus,
  deleteReportedMessage,
  removeReportedFromGroup,
  type ChatReportDTO,
} from '@/actions/chat-reports';
import { REPORT_REASON_LABELS } from '@/types/chat';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';

type Filter = 'open' | 'closed' | 'all';

const KIND_LABEL = { dm: 'محادثة المدرب', group: 'جروب دورة', peer: 'محادثة بين طالبين' } as const;
const STATUS_LABEL = { open: 'مفتوح', resolved: 'تمت المعالجة', dismissed: 'تم التجاهل' } as const;

export default function AdminChatReportsPage() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<Filter>('open');
  const [reports, setReports] = useState<ChatReportDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setReports(await getChatReports(filter));
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const run = async (id: string, fn: () => Promise<{ success: boolean; error?: string }>, okMsg: string, confirmMsg?: string) => {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setBusyId(id);
    const res = await fn();
    setBusyId(null);
    if (!res.success) {
      toast(res.error || 'حدث خطأ', 'error');
      return;
    }
    toast(okMsg, 'success');
    load();
  };

  const tabs: { id: Filter; label: string }[] = [
    { id: 'open', label: 'المفتوحة' },
    { id: 'closed', label: 'المغلقة' },
    { id: 'all', label: 'الكل' },
  ];

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        <Flag size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-text-primary">بلاغات الدردشة</h1>
      </div>

      <div className="mb-4 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={cn(
              'h-9 rounded-full border px-4 text-sm font-semibold transition-colors',
              filter === t.id ? 'border-accent bg-accent/15 text-accent-text' : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="flex items-center justify-center gap-2 py-12 text-sm text-text-secondary">
          <Loader2 size={16} className="animate-spin" /> جاري التحميل...
        </p>
      ) : reports.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] py-12 text-center text-sm text-text-secondary">
          لا توجد بلاغات {filter === 'open' ? 'مفتوحة' : ''}
        </p>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => {
            const open = r.status === 'open';
            const busy = busyId === r.id;
            return (
              <li key={r.id} className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-error/15 px-2.5 py-1 font-bold text-error">{REPORT_REASON_LABELS[r.reason]}</span>
                  <span className="rounded-full bg-glass-white-8 px-2.5 py-1 text-text-secondary">
                    {KIND_LABEL[r.kind]}
                    {r.courseTitle ? ` — ${r.courseTitle}` : ''}
                  </span>
                  <span className={cn('rounded-full px-2.5 py-1 font-semibold', open ? 'bg-yellow-500/15 text-yellow-400' : 'bg-green-500/15 text-green-400')}>
                    {STATUS_LABEL[r.status]}
                  </span>
                  <span className="ms-auto text-text-muted">{new Date(r.createdAt).toLocaleString('ar-EG')}</span>
                </div>

                <p className="mt-3 text-sm text-text-secondary">
                  <span className="font-semibold text-text-primary">{r.reporterName}</span> أبلغ عن رسالة من{' '}
                  <span className="font-semibold text-text-primary">{r.reportedUserName}</span>
                </p>

                <div className="mt-2 rounded-[var(--radius-md)] border border-glass-white-10 bg-glass-white-4 p-3">
                  {r.snapshotText && (
                    <p className="whitespace-pre-wrap break-words text-sm text-text-primary" dir="auto">
                      {r.snapshotText}
                    </p>
                  )}
                  {r.snapshotAttachmentType === 'image' && r.snapshotAttachmentUrl && (
                    <a href={r.snapshotAttachmentUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.snapshotAttachmentUrl} alt="صورة مبلّغ عنها" className="max-h-40 rounded-md" />
                    </a>
                  )}
                  {r.snapshotAttachmentType === 'file' && r.snapshotAttachmentUrl && (
                    <a href={r.snapshotAttachmentUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 text-sm text-accent-text underline">
                      <FileText size={15} /> فتح ملف PDF
                    </a>
                  )}
                  {r.snapshotAttachmentType === 'audio' && r.snapshotAttachmentUrl && (
                    <audio controls src={r.snapshotAttachmentUrl} className="mt-2 w-full max-w-xs" />
                  )}
                  {!r.snapshotText && !r.snapshotAttachmentType && <p className="text-sm text-text-muted">لا يوجد محتوى محفوظ</p>}
                </div>

                {r.note && (
                  <p className="mt-2 text-sm text-text-secondary">
                    <span className="font-semibold text-text-primary">ملاحظة المبلّغ:</span> {r.note}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-2">
                  {r.kind === 'dm' && r.studentId && (
                    <Link href={`/admin/messages?student=${r.studentId}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-xs font-semibold text-text-primary hover:bg-glass-white-6">
                      <ExternalLink size={13} /> فتح المحادثة
                    </Link>
                  )}
                  {r.kind === 'group' && r.courseId && (
                    <Link href={`/admin/groups?course=${r.courseId}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-xs font-semibold text-text-primary hover:bg-glass-white-6">
                      <ExternalLink size={13} /> فتح الجروب
                    </Link>
                  )}
                  {open && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(r.id, () => deleteReportedMessage(r.id), 'تم حذف الرسالة', 'حذف هذه الرسالة؟ (يمكنك لاحقًا حذفها نهائيًا من الدردشة)')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-error/40 px-3 text-xs font-semibold text-error hover:bg-error/10 disabled:opacity-50"
                      >
                        <Trash2 size={13} /> حذف الرسالة
                      </button>
                      {r.kind === 'group' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => run(r.id, () => removeReportedFromGroup(r.id), 'تمت إزالة الطالب من الجروب', `إزالة ${r.reportedUserName} من جروب الدورة؟`)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-error/40 px-3 text-xs font-semibold text-error hover:bg-error/10 disabled:opacity-50"
                        >
                          <UserMinus size={13} /> إزالة من الجروب
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(r.id, () => setChatReportStatus(r.id, 'resolved'), 'تم إغلاق البلاغ')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent-500 px-3 text-xs font-semibold text-white hover:bg-accent-600 disabled:opacity-50"
                      >
                        <Check size={13} /> تمت المعالجة
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(r.id, () => setChatReportStatus(r.id, 'dismissed'), 'تم تجاهل البلاغ')}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-xs font-semibold text-text-secondary hover:bg-glass-white-6 disabled:opacity-50"
                      >
                        <X size={13} /> تجاهل
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
