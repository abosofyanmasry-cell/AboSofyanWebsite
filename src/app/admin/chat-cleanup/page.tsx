'use client';

// ============================================================
// Admin Chat Cleanup — حذف سجل الدردشة نهائيًا لمدة محددة
// حذف فعلي من قاعدة البيانات ومن Cloudinary، بلا أرشيف ولا نسخة محفوظة
// ============================================================

import { useEffect, useState } from 'react';
import { Eraser, AlertTriangle, Loader2 } from 'lucide-react';
import {
  previewChatCleanup,
  runChatCleanup,
  type CleanupCounts,
  type CleanupOptions,
  type CleanupScope,
} from '@/actions/chat-cleanup';
import { getMyGroupCourses, type GroupCourseSummaryDTO } from '@/actions/group-chat';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';

const SCOPES: { id: CleanupScope; label: string; hint: string }[] = [
  { id: 'trainer', label: 'محادثات الطلاب مع المدرب', hint: 'الرسائل ومرفقاتها' },
  { id: 'groups', label: 'جروبات الدورات', hint: 'كل الجروبات أو جروب واحد' },
  { id: 'peers', label: 'محادثات الطلاب مع بعضهم', hint: 'الرسائل الخاصة بين الطلاب' },
  { id: 'reports', label: 'البلاغات', hint: 'بلاغات الرسائل' },
  { id: 'imageUsage', label: 'عدّاد الصور اليومي', hint: 'سجل حصة الصور' },
];

const PRESETS: { id: string; label: string; days: number }[] = [
  { id: '7', label: 'أقدم من 7 أيام', days: 7 },
  { id: '30', label: 'أقدم من 30 يومًا', days: 30 },
  { id: '90', label: 'أقدم من 3 شهور', days: 90 },
  { id: '180', label: 'أقدم من 6 شهور', days: 180 },
  { id: '365', label: 'أقدم من سنة', days: 365 },
  { id: 'all', label: 'كل السجلات حتى الآن', days: 0 },
  { id: 'custom', label: 'مدة محددة بين تاريخين', days: -1 },
];

const COUNT_LABELS: Record<keyof CleanupCounts, string> = {
  trainer: 'رسائل المدرب',
  groups: 'رسائل الجروبات',
  peers: 'رسائل الطلاب',
  reports: 'بلاغات',
  imageUsage: 'سجلات عدّاد الصور',
};

export default function AdminChatCleanupPage() {
  const { toast } = useToast();
  const [scopes, setScopes] = useState<CleanupScope[]>([]);
  const [preset, setPreset] = useState('30');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [courses, setCourses] = useState<GroupCourseSummaryDTO[]>([]);
  const [courseId, setCourseId] = useState('');
  const [counts, setCounts] = useState<CleanupCounts | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [running, setRunning] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [progress, setProgress] = useState<CleanupCounts | null>(null);

  useEffect(() => {
    getMyGroupCourses().then(setCourses);
  }, []);

  const buildOptions = (): CleanupOptions | null => {
    if (scopes.length === 0) {
      toast('اختر نوع السجلات المراد حذفها', 'error');
      return null;
    }
    let before: Date;
    let after: Date | undefined;
    if (preset === 'custom') {
      if (!from || !to) {
        toast('حدد تاريخ البداية والنهاية', 'error');
        return null;
      }
      after = new Date(`${from}T00:00:00`);
      before = new Date(`${to}T23:59:59.999`);
    } else if (preset === 'all') {
      before = new Date();
    } else {
      const days = PRESETS.find((p) => p.id === preset)?.days ?? 30;
      before = new Date(Date.now() - days * 86400000);
    }
    return {
      scopes,
      before: before.toISOString(),
      after: after?.toISOString(),
      courseId: scopes.includes('groups') && courseId ? courseId : undefined,
    };
  };

  const toggleScope = (id: CleanupScope) => {
    setCounts(null);
    setConfirmText('');
    setScopes((cur) => (cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id]));
  };

  const handlePreview = async () => {
    const opts = buildOptions();
    if (!opts) return;
    setPreviewing(true);
    const res = await previewChatCleanup(opts);
    setPreviewing(false);
    if (!res.success || !res.counts) {
      toast(res.error || 'تعذرت المعاينة', 'error');
      return;
    }
    setCounts(res.counts);
    setConfirmText('');
  };

  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;

  const handleRun = async () => {
    const opts = buildOptions();
    if (!opts || !counts || total === 0) return;
    setRunning(true);
    const sum: CleanupCounts = { trainer: 0, groups: 0, peers: 0, reports: 0, imageUsage: 0 };
    // ننفذ على دفعات حتى لا تتجاوز مهلة الخادم
    for (let guard = 0; guard < 200; guard++) {
      const res = await runChatCleanup(opts);
      if (!res.success || !res.counts) {
        toast(res.error || 'توقف الحذف بسبب خطأ', 'error');
        break;
      }
      (Object.keys(sum) as (keyof CleanupCounts)[]).forEach((k) => (sum[k] += res.counts![k]));
      setProgress({ ...sum });
      if (res.done) break;
    }
    setRunning(false);
    const deleted = Object.values(sum).reduce((a, b) => a + b, 0);
    toast(`تم حذف ${deleted} سجل نهائيًا`, 'success');
    setCounts(null);
    setConfirmText('');
  };

  const confirmWord = 'حذف';

  return (
    <div className="max-w-3xl">
      <div className="mb-2 flex items-center gap-2">
        <Eraser size={22} className="text-accent" />
        <h1 className="text-2xl font-bold text-text-primary">حذف سجل الدردشة</h1>
      </div>
      <p className="mb-6 text-sm text-text-secondary">
        يحذف السجلات التي تحددها نهائيًا من قاعدة البيانات، ويحذف الصور والتسجيلات وملفات PDF المرتبطة بها من التخزين. لا تُحفظ أي نسخة ولا يمكن التراجع.
      </p>

      <section className="mb-4 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <h2 className="mb-3 text-sm font-bold text-text-primary">1) ما الذي تريد حذفه؟</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {SCOPES.map((s) => (
            <label
              key={s.id}
              className={cn(
                'flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 transition-colors',
                scopes.includes(s.id) ? 'border-accent bg-accent/10' : 'border-glass-white-10 hover:bg-glass-white-6'
              )}
            >
              <input type="checkbox" checked={scopes.includes(s.id)} onChange={() => toggleScope(s.id)} className="mt-1 accent-[var(--color-accent)]" />
              <span>
                <span className="block text-sm font-medium text-text-primary">{s.label}</span>
                <span className="block text-[11px] text-text-muted">{s.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {scopes.includes('groups') && courses.length > 0 && (
          <div className="mt-3">
            <label htmlFor="cleanup-course" className="mb-1 block text-xs font-semibold text-text-secondary">
              الجروبات
            </label>
            <select
              id="cleanup-course"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setCounts(null);
              }}
              className="h-10 w-full rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
            >
              <option value="">كل جروبات الدورات</option>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.courseTitle}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <section className="mb-4 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <h2 className="mb-3 text-sm font-bold text-text-primary">2) المدة</h2>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPreset(p.id);
                setCounts(null);
                setConfirmText('');
              }}
              className={cn(
                'h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors',
                preset === p.id ? 'border-accent bg-accent/15 text-accent-text' : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-text-secondary">
              من تاريخ
              <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setCounts(null); }} className="mt-1 h-10 w-full rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 text-sm text-text-primary focus:border-accent focus:outline-none" />
            </label>
            <label className="text-xs text-text-secondary">
              إلى تاريخ
              <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setCounts(null); }} className="mt-1 h-10 w-full rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 text-sm text-text-primary focus:border-accent focus:outline-none" />
            </label>
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={handlePreview}
        disabled={previewing || running}
        className="mb-4 inline-flex h-11 items-center gap-2 rounded-full border border-accent px-6 text-sm font-semibold text-accent-text transition-colors hover:bg-accent/10 disabled:opacity-50"
      >
        {previewing ? <Loader2 size={15} className="animate-spin" /> : null} معاينة ما سيُحذف
      </button>

      {counts && (
        <section className="rounded-[var(--radius-lg)] border border-error/40 bg-error/5 p-4">
          <div className="mb-3 flex items-center gap-2 text-error">
            <AlertTriangle size={18} />
            <h2 className="text-sm font-bold">سيتم حذف {total} سجل نهائيًا</h2>
          </div>
          <ul className="mb-4 space-y-1 text-sm text-text-secondary">
            {(Object.keys(counts) as (keyof CleanupCounts)[])
              .filter((k) => scopes.includes(k as CleanupScope))
              .map((k) => (
                <li key={k} className="flex justify-between">
                  <span>{COUNT_LABELS[k]}</span>
                  <span className="font-semibold text-text-primary">{counts[k]}</span>
                </li>
              ))}
          </ul>

          {total === 0 ? (
            <p className="text-sm text-text-muted">لا توجد سجلات في هذه المدة.</p>
          ) : (
            <>
              <label className="mb-1 block text-xs font-semibold text-text-secondary">
                للتأكيد اكتب كلمة <span className="text-error">{confirmWord}</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="h-10 w-40 rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 text-base text-text-primary focus:border-error focus:outline-none sm:text-sm"
                  disabled={running}
                />
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={running || confirmText.trim() !== confirmWord}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-error px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {running ? <Loader2 size={15} className="animate-spin" /> : <Eraser size={15} />} حذف نهائي
                </button>
              </div>
              {running && progress && (
                <p className="mt-2 text-xs text-text-muted">
                  تم حذف {Object.values(progress).reduce((a, b) => a + b, 0)} حتى الآن... لا تغلق الصفحة
                </p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
