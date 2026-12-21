'use client';

// ============================================================
// Admin Backup — نسخة احتياطية كاملة لقاعدة البيانات + استعادتها
// للمدير الرئيسي فقط. التنزيل ملف .jsonl واحد (بث تدريجي)، والاستعادة ترفع نفس الملف
// وتُعيد كل البيانات إلى مكانها بنفس الـ _id والتواريخ والأنواع.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, DatabaseBackup, Download, Loader2, Upload } from 'lucide-react';
import { getBackupCollections, type BackupCollectionDTO } from '@/actions/admin-backup';
import { getAdminAccessInfo } from '@/actions/site-content';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';

const MAX_BATCH_BYTES = 2.5 * 1024 * 1024; // أقل من حد طلبات Vercel (4.5MB)
const MAX_BATCH_DOCS = 1000;
const CONFIRM_WORD = 'استعادة';

type Mode = 'merge' | 'replace';

interface RestoreSummary {
  docs: number;
  upserted: number;
  modified: number;
  failed: number;
  errors: string[];
  warnings: string[];
}

async function post(body: string): Promise<{ ok: boolean; upserted?: number; modified?: number; failed?: number; error?: string }> {
  let lastErr = 'خطأ غير معروف';
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) return json;
      lastErr = json?.error || `HTTP ${res.status}`;
      if (res.status === 400 || res.status === 403) break; // لا فائدة من إعادة المحاولة
    } catch (e) {
      lastErr = (e as Error).message;
    }
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
  return { ok: false, error: lastErr };
}

export default function AdminBackupPage() {
  const { toast } = useToast();
  const [owner, setOwner] = useState<boolean | null>(null);
  const [database, setDatabase] = useState('');
  const [collections, setCollections] = useState<BackupCollectionDTO[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<Mode>('merge');
  const [confirm, setConfirm] = useState('');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState('');
  const [summary, setSummary] = useState<RestoreSummary | null>(null);
  const cancelRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    const access = await getAdminAccessInfo();
    setOwner(access.isOwner);
    if (access.isOwner) {
      const res = await getBackupCollections();
      if (res.success) {
        setDatabase(res.data.database);
        setCollections(res.data.collections);
        setSelected(new Set(res.data.collections.map((c) => c.name)));
      } else toast(res.error, 'error');
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const totalDocs = useMemo(
    () => collections.filter((c) => selected.has(c.name)).reduce((a, c) => a + c.count, 0),
    [collections, selected]
  );
  const allSelected = selected.size === collections.length;

  const toggle = (name: string) =>
    setSelected((cur) => {
      const n = new Set(cur);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });

  const downloadHref = useMemo(() => {
    if (allSelected || selected.size === 0) return '/api/admin/backup';
    return `/api/admin/backup?collections=${encodeURIComponent(Array.from(selected).join(','))}`;
  }, [allSelected, selected]);

  // ─────────────── الاستعادة ───────────────
  const runRestore = async () => {
    if (!file) return;
    cancelRef.current = false;
    setRunning(true);
    setSummary(null);
    setProgress(0);

    const sum: RestoreSummary = { docs: 0, upserted: 0, modified: 0, failed: 0, errors: [], warnings: [] };
    const counted: Record<string, number> = {};
    let endCounts: Record<string, number> | null = null;
    let sawHeader = false;
    let fatal = false;

    let batch: string[] = [];
    let batchBytes = 0;
    let batchColl = '';
    const enc = new TextEncoder();

    const flush = async () => {
      if (!batch.length) return;
      const body = `{"collection":${JSON.stringify(batchColl)},"docs":[${batch.join(',')}]}`;
      const n = batch.length;
      batch = [];
      batchBytes = 0;
      const r = await post(body);
      if (!r.ok) {
        sum.failed += n;
        sum.errors.push(`${batchColl}: ${r.error}`);
        if (sum.errors.length >= 5) fatal = true;
        return;
      }
      sum.upserted += r.upserted ?? 0;
      sum.modified += r.modified ?? 0;
      sum.failed += r.failed ?? 0;
      if (r.error) sum.errors.push(`${batchColl}: ${r.error}`);
    };

    const handleLine = async (line: string) => {
      if (!line) return;
      if (line.startsWith('{"c":"')) {
        const sep = line.indexOf('","d":');
        if (sep < 0 || !sawHeader) return;
        const coll = line.slice(6, sep);
        const doc = line.slice(sep + 6, -1);
        const bytes = enc.encode(doc).length + 1;
        if (coll !== batchColl || batch.length >= MAX_BATCH_DOCS || batchBytes + bytes > MAX_BATCH_BYTES) {
          await flush();
          batchColl = coll;
        }
        batch.push(doc);
        batchBytes += bytes;
        counted[coll] = (counted[coll] ?? 0) + 1;
        sum.docs++;
        return;
      }
      let obj: Record<string, unknown>;
      try {
        obj = JSON.parse(line);
      } catch {
        sum.warnings.push('سطر غير صالح تم تخطّيه');
        return;
      }
      if (obj._backup) {
        const b = obj._backup as { format?: string };
        if (b.format !== 'abu-sufyan-backup') throw new Error('هذا ليس ملف نسخة احتياطية من هذا الموقع');
        sawHeader = true;
      } else if (typeof obj._collection === 'string') {
        if (!sawHeader) throw new Error('ملف غير صالح (لا توجد ترويسة)');
        await flush();
        batchColl = obj._collection;
        setCurrent(obj._collection);
        const r = await post(JSON.stringify({ collection: obj._collection, mode, begin: true }));
        if (!r.ok) {
          sum.errors.push(`${obj._collection}: ${r.error}`);
          fatal = true;
        }
      } else if (obj._end) {
        endCounts = (obj.counts as Record<string, number>) ?? {};
      }
    };

    try {
      const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
      let tail = '';
      let readBytes = 0;
      while (true) {
        if (cancelRef.current || fatal) break;
        const { value, done } = await reader.read();
        if (done) break;
        readBytes += value.length;
        const parts = (tail + value).split('\n');
        tail = parts.pop() ?? '';
        for (const line of parts) {
          await handleLine(line);
          if (cancelRef.current || fatal) break;
        }
        setProgress(Math.min(99, Math.round((readBytes / Math.max(1, file.size)) * 100)));
      }
      if (!cancelRef.current && !fatal) {
        if (tail) await handleLine(tail);
        await flush();
      }

      if (cancelRef.current) {
        sum.warnings.push('أُوقفت الاستعادة يدويًا قبل الاكتمال.');
      } else if (fatal) {
        sum.warnings.push('توقفت الاستعادة بسبب أخطاء متكررة.');
      } else {
        if (!endCounts) {
          sum.warnings.push('الملف لا يحتوي على خاتمة — قد يكون التنزيل ناقصًا. أعد تنزيل النسخة وجرّب مرة أخرى.');
        } else {
          for (const [c, n] of Object.entries(endCounts)) {
            if ((counted[c] ?? 0) !== n) sum.warnings.push(`المجموعة ${c}: المتوقع ${n} مستند والمقروء ${counted[c] ?? 0}.`);
          }
        }
        await post(JSON.stringify({ done: true }));
        setProgress(100);
      }
    } catch (e) {
      sum.errors.push((e as Error).message);
    }

    setSummary(sum);
    setRunning(false);
    setCurrent('');
    setConfirm('');
    if (!sum.errors.length && !sum.warnings.length && !sum.failed) toast('اكتملت الاستعادة بنجاح', 'success');
  };

  const canRestore = !!file && !running && (mode === 'merge' || confirm.trim() === CONFIRM_WORD);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-muted">
        <Loader2 size={16} className="animate-spin" /> جارٍ التحميل...
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="max-w-xl rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-5 text-sm text-text-secondary">
        النسخ الاحتياطي والاستعادة متاحان للمدير الرئيسي فقط، لأن النسخة تحتوي على بيانات كل المستخدمين.
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-4">
      <header>
        <div className="mb-1 flex items-center gap-2">
          <DatabaseBackup size={22} className="text-accent" />
          <h1 className="text-2xl font-bold text-text-primary">نسخ احتياطي واستعادة</h1>
        </div>
        <p className="text-sm text-text-secondary">
          نزّل كل محتوى قاعدة البيانات في ملف واحد، وارفعه لاحقًا (على نفس الموقع أو موقع جديد) فتعود كل البيانات في مكانها
          بنفس المعرّفات والتواريخ. القاعدة الحالية: <span dir="ltr" className="font-mono">{database}</span>
        </p>
      </header>

      {/* ───── تنزيل ───── */}
      <section className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <h2 className="mb-3 text-sm font-bold text-text-primary">1) تنزيل نسخة احتياطية</h2>
        <div className="mb-2 flex items-center justify-between text-xs text-text-muted">
          <span>
            {selected.size} من {collections.length} مجموعة — نحو {totalDocs.toLocaleString('ar-EG')} مستند
          </span>
          <button
            type="button"
            className="font-semibold text-accent-text hover:underline"
            onClick={() => setSelected(allSelected ? new Set() : new Set(collections.map((c) => c.name)))}
          >
            {allSelected ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
          </button>
        </div>
        <div className="grid max-h-72 gap-1.5 overflow-y-auto sm:grid-cols-2">
          {collections.map((c) => (
            <label
              key={c.name}
              className={cn(
                'flex cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border px-3 py-2 text-sm transition-colors',
                selected.has(c.name) ? 'border-accent bg-accent/10' : 'border-glass-white-10 hover:bg-glass-white-6'
              )}
            >
              <input type="checkbox" checked={selected.has(c.name)} onChange={() => toggle(c.name)} className="accent-[var(--color-accent)]" />
              <span dir="ltr" className="flex-1 truncate text-start font-mono text-xs text-text-primary">{c.name}</span>
              <span className="text-xs text-text-muted">{c.count.toLocaleString('ar-EG')}</span>
            </label>
          ))}
        </div>
        <a
          href={downloadHref}
          aria-disabled={selected.size === 0}
          className={cn(
            'mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90',
            selected.size === 0 && 'pointer-events-none opacity-40'
          )}
        >
          <Download size={16} /> تنزيل النسخة الاحتياطية
        </a>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-text-muted">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-warning" />
          الملف يحتوي على بيانات المستخدمين وكلمات المرور المشفّرة — احفظه في مكان خاص ولا تشاركه. الصور والملفات المرفوعة تبقى على Cloudinary ولا تدخل
          في النسخة (فقط روابطها). لو القاعدة كبيرة وانقطع التنزيل، نزّل على مرات بتحديد مجموعات أقل.
        </p>
      </section>

      {/* ───── استعادة ───── */}
      <section className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <h2 className="mb-3 text-sm font-bold text-text-primary">2) استعادة من ملف</h2>

        <input
          type="file"
          accept=".jsonl,.ndjson,.json,application/x-ndjson,application/json"
          disabled={running}
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setSummary(null);
          }}
          className="block w-full text-sm text-text-secondary file:ml-3 file:rounded-full file:border-0 file:bg-accent/15 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-accent-text"
        />

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {(
            [
              { id: 'merge', title: 'دمج (آمن — الافتراضي)', hint: 'يضيف المستندات الناقصة ويستبدل المتطابقة بالمعرّف، ولا يحذف شيئًا موجودًا.' },
              { id: 'replace', title: 'استبدال كامل', hint: 'يمسح كل مجموعة موجودة في الملف ثم يعيدها كما كانت. للانتقال إلى قاعدة جديدة أو الرجوع لنقطة قديمة.' },
            ] as { id: Mode; title: string; hint: string }[]
          ).map((m) => (
            <label
              key={m.id}
              className={cn(
                'flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-md)] border px-3 py-2.5 transition-colors',
                mode === m.id ? (m.id === 'replace' ? 'border-error bg-error/5' : 'border-accent bg-accent/10') : 'border-glass-white-10 hover:bg-glass-white-6'
              )}
            >
              <input type="radio" name="restore-mode" checked={mode === m.id} disabled={running} onChange={() => setMode(m.id)} className="mt-1 accent-[var(--color-accent)]" />
              <span>
                <span className="block text-sm font-medium text-text-primary">{m.title}</span>
                <span className="block text-[11px] leading-relaxed text-text-muted">{m.hint}</span>
              </span>
            </label>
          ))}
        </div>

        {mode === 'replace' && (
          <div className="mt-3 rounded-[var(--radius-md)] border border-error/40 bg-error/5 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-error">
              <AlertTriangle size={14} /> سيُحذف محتوى كل مجموعة موجودة في الملف قبل إعادتها (بما فيها المستخدمون).
            </p>
            <label className="mb-1 block text-xs font-semibold text-text-secondary">
              للتأكيد اكتب كلمة <span className="text-error">{CONFIRM_WORD}</span>
            </label>
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={running}
              className="h-10 w-40 rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 text-base text-text-primary focus:border-error focus:outline-none sm:text-sm"
            />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={runRestore}
            disabled={!canRestore}
            className={cn(
              'inline-flex h-11 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40',
              mode === 'replace' ? 'bg-error' : 'bg-accent'
            )}
          >
            {running ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} ابدأ الاستعادة
          </button>
          {running && (
            <button
              type="button"
              onClick={() => (cancelRef.current = true)}
              className="h-11 rounded-full border border-glass-white-15 px-5 text-sm font-semibold text-text-secondary hover:bg-glass-white-6"
            >
              إيقاف
            </button>
          )}
        </div>

        {running && (
          <div className="mt-4">
            <div className="h-2 overflow-hidden rounded-full bg-glass-white-10">
              <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-text-muted">
              {progress}% {current && <>— <span dir="ltr" className="font-mono">{current}</span></>} — لا تغلق الصفحة
            </p>
          </div>
        )}

        {summary && (
          <div
            className={cn(
              'mt-4 rounded-[var(--radius-md)] border p-3 text-sm',
              summary.errors.length || summary.failed ? 'border-error/40 bg-error/5' : summary.warnings.length ? 'border-warning/40 bg-warning/5' : 'border-success/40 bg-success/5'
            )}
          >
            <p className="mb-1 flex items-center gap-1.5 font-bold text-text-primary">
              {summary.errors.length || summary.failed ? <AlertTriangle size={16} className="text-error" /> : <CheckCircle2 size={16} className="text-success" />}
              {summary.errors.length || summary.failed ? 'انتهت الاستعادة مع أخطاء' : 'انتهت الاستعادة'}
            </p>
            <ul className="space-y-0.5 text-xs text-text-secondary">
              <li>مستندات في الملف: {summary.docs.toLocaleString('ar-EG')}</li>
              <li>مضافة جديدة: {summary.upserted.toLocaleString('ar-EG')} — مُحدَّثة: {summary.modified.toLocaleString('ar-EG')}</li>
              {summary.failed > 0 && <li className="text-error">فشلت: {summary.failed.toLocaleString('ar-EG')}</li>}
              {[...summary.errors, ...summary.warnings].slice(0, 8).map((m, i) => (
                <li key={i} className="text-warning">{m}</li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-text-muted">
              بعد الاستعادة إلى قاعدة جديدة: افتح «مساحة التخزين ← الفهارس ← إنشاء الفهارس الناقصة» لإعادة بناء الفهارس (تلقائيًا غير مفعّل في الإنتاج).
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
