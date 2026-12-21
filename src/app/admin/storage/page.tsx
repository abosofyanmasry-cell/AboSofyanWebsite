'use client';

// ============================================================
// Admin Storage — مساحة تخزين قاعدة البيانات
// نظرة عامة • الملفات (مستخدمة / غير مستخدمة + حذف) • إدارة الفهارس • فحص السرعة • تنظيف آمن للسجلات القديمة
// ============================================================

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  Database,
  Copy,
  Download,
  ExternalLink,
  File as FileIcon,
  FileSearch,
  FileText,
  Film,
  FolderOpen,
  Gauge,
  HardDrive,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutGrid,
  List as ListIcon,
  ListTree,
  Loader2,
  Music,
  RefreshCw,
  Search,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  createMissingIndexes,
  deleteStorageFiles,
  dropIndex,
  getIndexesReport,
  getLargestDocuments,
  getStorageFiles,
  getStorageOverview,
  previewStorageCleanup,
  runLatencyTest,
  runQueryDiagnostics,
  runStorageCleanup,
  type CollectionStatDTO,
  type IndexesReportDTO,
  type LargestDocDTO,
  type LatencyDTO,
  type QueryCheckDTO,
  type StorageFileDTO,
  type StorageFileKind,
  type StorageFilesReportDTO,
  type StorageCleanupPreviewDTO,
  type StorageCleanupTaskId,
  type StorageOverviewDTO,
} from '@/actions/admin-storage';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';

// ─── أدوات مساعدة ──────────────────────────────────────────
function fmtBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0 ب';
  const units = ['ب', 'ك.ب', 'م.ب', 'ج.ب', 'ت.ب'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  const v = n / Math.pow(1024, i);
  return `${v >= 100 || i === 0 ? v.toFixed(0) : v.toFixed(1)} ${units[i]}`;
}

const fmtNum = (n: number) => n.toLocaleString('en-US');

const inputCls =
  'h-10 rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] px-3 text-sm text-text-primary focus:border-accent focus:outline-none';
const cardCls = 'rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4 md:p-5';

type TabId = 'overview' | 'files' | 'indexes' | 'speed' | 'cleanup';

const TABS: { id: TabId; label: string; icon: typeof Database }[] = [
  { id: 'overview', label: 'نظرة عامة', icon: HardDrive },
  { id: 'files', label: 'الملفات', icon: FolderOpen },
  { id: 'indexes', label: 'الفهارس', icon: ListTree },
  { id: 'speed', label: 'فحص السرعة', icon: Gauge },
  { id: 'cleanup', label: 'تنظيف السجلات', icon: Trash2 },
];

const levelColor = (l: 'good' | 'warn' | 'bad' | 'error' | 'info') =>
  l === 'good' ? 'var(--color-success, #10b981)' : l === 'bad' || l === 'error' ? 'var(--color-error, #ef4444)' : l === 'warn' ? 'var(--gold, #f59e0b)' : 'var(--color-accent)';

function Badge({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'warn' | 'bad' | 'good' | 'info' }) {
  const color = tone === 'muted' ? 'var(--color-text-muted)' : levelColor(tone);
  return (
    <span
      className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
      style={{ color, borderColor: `color-mix(in srgb, ${color} 40%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` }}
    >
      {children}
    </span>
  );
}

export default function AdminStoragePage() {
  const [tab, setTab] = useState<TabId>('overview');

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Database size={22} className="text-accent" />
            <h1 className="text-2xl font-bold text-text-primary">مساحة تخزين قاعدة البيانات</h1>
          </div>
          <p className="max-w-2xl text-sm text-text-secondary">
            راقب حجم القاعدة، واستعرض الملفات المرفوعة وتعرّف على المستخدم منها وغير المستخدم، وأدِر الفهارس، وشخّص أسباب البطء، ونظّف السجلات القديمة بأمان.
          </p>
        </div>
      </header>

      <nav className="flex flex-wrap gap-2" aria-label="أقسام مساحة التخزين">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
              tab === t.id ? 'border-accent bg-accent/15 text-accent-text' : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6'
            )}
          >
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'files' && <FilesTab />}
      {tab === 'indexes' && <IndexesTab />}
      {tab === 'speed' && <SpeedTab />}
      {tab === 'cleanup' && <CleanupTab />}
    </div>
  );
}

// ============================================================
// 1) نظرة عامة
// ============================================================
function OverviewTab() {
  const { toast } = useToast();
  const [data, setData] = useState<StorageOverviewDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'size' | 'count' | 'name'>('size');
  const [largest, setLargest] = useState<{ name: string; docs: LargestDocDTO[] } | null>(null);
  const [largestLoading, setLargestLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getStorageOverview();
    setLoading(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    setData(res.data);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    if (!data) return [];
    const list = data.collections.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
    return [...list].sort((a, b) =>
      sort === 'name' ? a.name.localeCompare(b.name) : sort === 'count' ? b.count - a.count : b.dataSize + b.indexSize - (a.dataSize + a.indexSize)
    );
  }, [data, q, sort]);

  const showLargest = async (c: CollectionStatDTO) => {
    setLargestLoading(c.name);
    const res = await getLargestDocuments(c.name);
    setLargestLoading(null);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    setLargest({ name: c.name, docs: res.data });
  };

  const exportCsv = () => {
    if (!data) return;
    const head = ['المجموعة', 'عدد المستندات', 'حجم البيانات (بايت)', 'حجم الفهارس (بايت)', 'متوسط المستند (بايت)', 'النسبة %'];
    const lines = data.collections.map((c) => [c.name, c.count, c.dataSize, c.indexSize, Math.round(c.avgObjSize), c.share.toFixed(2)].join(','));
    const blob = new Blob(['\uFEFF' + [head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `storage-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (loading && !data) return <p className="flex items-center gap-2 text-sm text-text-secondary"><Loader2 size={16} className="animate-spin" /> جاري قراءة إحصاءات القاعدة...</p>;
  if (!data) return null;

  const pct = Math.min(100, data.usedPercent);
  const barColor = data.usedPercent >= 90 ? 'var(--color-error, #ef4444)' : data.usedPercent >= 75 ? 'var(--gold, #f59e0b)' : 'var(--color-accent)';

  return (
    <div className="space-y-5">
      {/* الاستهلاك */}
      <section className={cardCls}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs text-text-muted">المساحة المستخدمة (بيانات + فهارس) — كل قواعد الـ Cluster مثل Atlas</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums text-text-primary">
              {fmtBytes(data.usedBytes)} <span className="text-base font-semibold text-text-muted">من {fmtBytes(data.limitBytes)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-glass-white-15 px-4 text-xs font-semibold text-text-secondary hover:bg-glass-white-6 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> تحديث
          </button>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-glass-white-10" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: barColor }} />
        </div>
        <p className="mt-2 text-xs text-text-muted">
          {data.usedPercent.toFixed(1)}% مستخدم • الحد الافتراضي 512 م.ب (خطة Atlas المجانية) — غيّره بمتغير البيئة <code dir="ltr">MONGODB_STORAGE_LIMIT_MB</code>
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: 'حجم البيانات', value: fmtBytes(data.dataSize), icon: Layers },
            { label: 'حجم الفهارس', value: fmtBytes(data.indexSize), icon: ListTree },
            { label: 'على القرص', value: fmtBytes(data.storageSize), icon: HardDrive },
            { label: 'عدد المستندات', value: fmtNum(data.objects), icon: Database },
          ].map((s) => (
            <div key={s.label} className="rounded-[var(--radius-md)] border border-glass-white-10 p-3">
              <s.icon size={16} className="mb-1 text-accent" />
              <p className="text-lg font-bold tabular-nums text-text-primary">{s.value}</p>
              <p className="text-[11px] text-text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* التنبيهات */}
      {data.alerts.length > 0 && (
        <section className="space-y-2">
          {data.alerts.map((a, i) => (
            <div key={i} className="flex items-start gap-2 rounded-[var(--radius-md)] border px-3 py-2.5 text-sm" style={{ borderColor: `color-mix(in srgb, ${levelColor(a.level)} 45%, transparent)`, background: `color-mix(in srgb, ${levelColor(a.level)} 8%, transparent)` }}>
              {a.level === 'info' ? <Info size={16} className="mt-0.5 shrink-0" style={{ color: levelColor('info') }} /> : <AlertTriangle size={16} className="mt-0.5 shrink-0" style={{ color: levelColor(a.level) }} />}
              <span className="text-text-primary">{a.text}</span>
            </div>
          ))}
        </section>
      )}

      {/* النمو */}
      <section className={cardCls}>
        <h2 className="mb-1 font-bold text-text-primary">نمو التخزين</h2>
        <p className="mb-3 text-xs text-text-secondary">
          {data.growthBytesPerDay !== null
            ? `متوسط النمو ${data.growthBytesPerDay >= 0 ? '+' : ''}${fmtBytes(Math.abs(data.growthBytesPerDay))} يوميًا${data.daysUntilFull !== null ? ` • الامتلاء المتوقع خلال ${data.daysUntilFull} يومًا` : ''}`
            : 'تُسجَّل لقطة يومية تلقائيًا كلما فتحت هذه الصفحة؛ سيظهر المنحنى بعد يومين على الأقل.'}
        </p>
        {data.growth.length >= 2 && (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.growth}>
              <defs>
                <linearGradient id="storageGrowth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-accent, #06b6d4)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--color-accent, #06b6d4)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--glass-white-10)" />
              <XAxis dataKey="date" tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => fmtBytes(v)} width={70} />
              <Tooltip
                contentStyle={{ backgroundColor: 'var(--color-bg-default)', border: '1px solid var(--glass-white-15)', borderRadius: '12px', color: 'var(--color-text-primary)', fontSize: '13px', direction: 'rtl' }}
                formatter={(v: number) => [fmtBytes(v), 'المستخدم']}
              />
              <Area type="monotone" dataKey="used" stroke="var(--color-accent, #06b6d4)" strokeWidth={2.5} fill="url(#storageGrowth)" />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </section>

      {/* قواعد الـ Cluster */}
      <section className={cardCls}>
        <h2 className="mb-3 font-bold text-text-primary">قواعد البيانات في الـ Cluster ({data.databases.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="text-xs text-text-muted">
                <th className="py-2 font-semibold">القاعدة</th>
                <th className="py-2 font-semibold">البيانات</th>
                <th className="py-2 font-semibold">الفهارس</th>
                <th className="py-2 font-semibold">على القرص</th>
                <th className="py-2 font-semibold">المستندات</th>
              </tr>
            </thead>
            <tbody>
              {data.databases.map((d) => (
                <tr key={d.name} className="border-t border-glass-white-10">
                  <td className="py-2.5 text-text-primary" dir="ltr">
                    {d.name}
                    {d.current ? ' • الموقع' : ''}
                    {d.system ? ' • نظام (غير محسوب)' : ''}
                  </td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(d.dataSize)}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(d.indexSize)}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(d.storageSize)}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtNum(d.objects)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* المجموعات */}
      <section className={cardCls}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-text-primary">مجموعات قاعدة «{data.dbName}» ({data.collections.length})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث باسم المجموعة" className={cn(inputCls, 'w-48 pr-9')} />
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={inputCls} aria-label="ترتيب">
              <option value="size">الأكبر حجمًا</option>
              <option value="count">الأكثر مستندات</option>
              <option value="name">الاسم</option>
            </select>
            <button type="button" onClick={exportCsv} className="inline-flex h-10 items-center gap-2 rounded-full border border-glass-white-15 px-4 text-xs font-semibold text-text-secondary hover:bg-glass-white-6">
              <Download size={14} /> تصدير CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-glass-white-10 text-xs text-text-muted">
                <th className="py-2 text-right font-semibold">المجموعة</th>
                <th className="py-2 text-right font-semibold">المستندات</th>
                <th className="py-2 text-right font-semibold">البيانات</th>
                <th className="py-2 text-right font-semibold">الفهارس</th>
                <th className="py-2 text-right font-semibold">متوسط المستند</th>
                <th className="py-2 text-right font-semibold">النسبة</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.name} className="border-b border-glass-white-6 last:border-0">
                  <td className="py-2.5 font-medium text-text-primary" dir="ltr" style={{ textAlign: 'right' }}>{c.name}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtNum(c.count)}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(c.dataSize)}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(c.indexSize)}</td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(c.avgObjSize)}</td>
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-glass-white-10">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, c.share)}%` }} />
                      </div>
                      <span className="text-xs tabular-nums text-text-muted">{c.share.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="py-2.5 text-left">
                    <button
                      type="button"
                      onClick={() => showLargest(c)}
                      disabled={largestLoading === c.name || c.count === 0}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-[11px] font-semibold text-text-secondary hover:bg-glass-white-6 disabled:opacity-40"
                      title="عرض أكبر المستندات حجمًا"
                    >
                      {largestLoading === c.name ? <Loader2 size={12} className="animate-spin" /> : <FileSearch size={12} />} أكبر المستندات
                    </button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-sm text-text-muted">لا توجد نتائج</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {largest && (
          <div className="mt-4 rounded-[var(--radius-md)] border border-accent/40 bg-accent/5 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-bold text-text-primary">أكبر المستندات في <span dir="ltr">{largest.name}</span></p>
              <button type="button" onClick={() => setLargest(null)} className="text-xs text-text-muted hover:text-text-primary">إغلاق</button>
            </div>
            <ul className="space-y-1 text-sm">
              {largest.docs.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3">
                  <span className="truncate text-text-secondary">{d.label} <span className="text-[11px] text-text-muted" dir="ltr">({d.id.slice(-6)})</span></span>
                  <span className="shrink-0 font-semibold tabular-nums text-text-primary">{fmtBytes(d.size)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-text-muted">المستندات الكبيرة جدًا (مثل دورة بمنهج ضخم أو محادثة مليئة بالنصوص) تُبطئ القراءة كلما طُلبت.</p>
          </div>
        )}
      </section>
    </div>
  );
}

// ============================================================
// 1-ب) الملفات المرفوعة (Cloudinary): شارة «مستخدم / غير مستخدم» + حذف
// ============================================================
const KIND_LABEL: Record<StorageFileKind, string> = { image: 'صورة', audio: 'صوت', video: 'فيديو', pdf: 'PDF', file: 'ملف' };

const fmtDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

function KindIcon({ kind, size = 28 }: { kind: StorageFileKind; size?: number }) {
  const Icon = kind === 'image' ? ImageIcon : kind === 'audio' ? Music : kind === 'video' ? Film : kind === 'pdf' ? FileText : FileIcon;
  return <Icon size={size} />;
}

/** مصغّرة خفيفة من Cloudinary بدل تحميل الصورة الأصلية */
function thumbUrl(f: StorageFileDTO): string | null {
  if (f.kind !== 'image' || !f.url.includes('/upload/')) return null;
  return f.url.replace('/upload/', '/upload/c_fill,w_280,h_280,q_auto,f_auto/');
}

function FileThumb({ f, className }: { f: StorageFileDTO; className?: string }) {
  const [failed, setFailed] = useState(false);
  const src = thumbUrl(f);
  return (
    <div className={cn('relative flex items-center justify-center overflow-hidden bg-glass-white-6 text-text-muted', className)}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={f.name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <KindIcon kind={f.kind} />
      )}
    </div>
  );
}

function UsageBadge({ used }: { used: boolean }) {
  return used ? (
    <Badge tone="good">
      <CheckCircle2 size={11} className="ms-0.5 me-1" /> مستخدم
    </Badge>
  ) : (
    <Badge tone="warn">
      <AlertTriangle size={11} className="ms-0.5 me-1" /> غير مستخدم
    </Badge>
  );
}

function usedInText(f: StorageFileDTO, max = 2): string {
  const labels = f.usedIn.map((u) => (u.count > 1 ? `${u.label} (${fmtNum(u.count)})` : u.label));
  if (labels.length <= max) return labels.join('، ');
  return `${labels.slice(0, max).join('، ')} +${fmtNum(labels.length - max)}`;
}

function FilesTab() {
  const { toast } = useToast();
  const [data, setData] = useState<StorageFilesReportDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [usage, setUsage] = useState<'all' | 'used' | 'unused'>('all');
  const [kind, setKind] = useState<'all' | StorageFileKind>('all');
  const [sort, setSort] = useState<'new' | 'size' | 'name'>('new');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(60);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getStorageFiles();
    setLoading(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    setData(res.data);
    setSelected(new Set());
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = useMemo(() => {
    const files = data?.files ?? [];
    const used = files.filter((f) => f.used);
    const unused = files.filter((f) => !f.used);
    const sum = (list: StorageFileDTO[]) => list.reduce((a, f) => a + f.bytes, 0);
    return { total: files.length, totalBytes: sum(files), used: used.length, usedBytes: sum(used), unused: unused.length, unusedBytes: sum(unused) };
  }, [data]);

  const list = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    const filtered = data.files.filter((f) => {
      if (usage === 'used' && !f.used) return false;
      if (usage === 'unused' && f.used) return false;
      if (kind !== 'all' && f.kind !== kind) return false;
      if (!needle) return true;
      return f.name.toLowerCase().includes(needle) || f.folder.toLowerCase().includes(needle) || f.usedIn.some((u) => u.label.toLowerCase().includes(needle));
    });
    return [...filtered].sort((a, b) => (sort === 'size' ? b.bytes - a.bytes : sort === 'name' ? a.name.localeCompare(b.name) : b.createdAt.localeCompare(a.createdAt)));
  }, [data, q, usage, kind, sort]);

  // أي تغيير في التصفية يعيد العرض لأول صفحة
  useEffect(() => {
    setLimit(60);
  }, [q, usage, kind, sort]);

  const shown = list.slice(0, limit);
  const allShownSelected = shown.length > 0 && shown.every((f) => selected.has(f.key));
  const unusedInList = list.filter((f) => !f.used);

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const toggleShown = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allShownSelected) shown.forEach((f) => next.delete(f.key));
      else shown.forEach((f) => next.add(f.key));
      return next;
    });

  const copyLink = async (f: StorageFileDTO) => {
    try {
      await navigator.clipboard.writeText(f.url);
      toast('تم نسخ رابط الملف', 'success');
    } catch {
      toast('تعذّر نسخ الرابط', 'error');
    }
  };

  const runDelete = async (targets: StorageFileDTO[]) => {
    if (targets.length === 0) return;
    const usedTargets = targets.filter((f) => f.used);
    const bytes = targets.reduce((a, f) => a + f.bytes, 0);
    let message = `سيتم حذف ${fmtNum(targets.length)} ملف (${fmtBytes(bytes)}) نهائيًا من Cloudinary ولا يمكن التراجع.`;
    if (usedTargets.length > 0) {
      const where = Array.from(new Set(usedTargets.flatMap((f) => f.usedIn.map((u) => u.label)))).slice(0, 5).join('، ');
      message = `⚠️ ${fmtNum(usedTargets.length)} من هذه الملفات مستخدمة حاليًا (في: ${where}).\nحذفها سيجعل الصور والمرفقات المرتبطة بها لا تظهر في الموقع.\n\n${message}\n\nهل تريد المتابعة؟`;
    } else {
      message += '\n\nهل أنت متأكد؟';
    }
    if (!window.confirm(message)) return;

    setDeleting(true);
    const res = await deleteStorageFiles(targets.map((f) => ({ publicId: f.publicId, resourceType: f.resourceType })));
    setDeleting(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    const gone = new Set(res.data.deletedKeys);
    setData((d) => (d ? { ...d, files: d.files.filter((f) => !gone.has(f.key)) } : d));
    setSelected((prev) => {
      const next = new Set(prev);
      gone.forEach((k) => next.delete(k));
      return next;
    });
    if (res.data.failedKeys.length > 0) toast(`تم حذف ${fmtNum(gone.size)} ملف وتعذّر حذف ${fmtNum(res.data.failedKeys.length)}`, 'error');
    else toast(`تم حذف ${fmtNum(gone.size)} ملف`, 'success');
  };

  const selectedFiles = useMemo(() => (data?.files ?? []).filter((f) => selected.has(f.key)), [data, selected]);

  if (loading && !data) {
    return (
      <p className="flex items-center gap-2 text-sm text-text-secondary">
        <Loader2 size={16} className="animate-spin" /> جاري قراءة الملفات وفحص استخدامها... قد يستغرق ثوانٍ
      </p>
    );
  }
  if (!data) {
    return (
      <section className={cardCls}>
        <p className="text-sm text-text-secondary">تعذّر تحميل الملفات.</p>
        <button type="button" onClick={load} className="mt-3 inline-flex h-9 items-center gap-2 rounded-full border border-glass-white-15 px-4 text-xs font-semibold text-text-secondary hover:bg-glass-white-6">
          <RefreshCw size={14} /> إعادة المحاولة
        </button>
      </section>
    );
  }

  const usageTabs: { id: typeof usage; label: string; count: number }[] = [
    { id: 'all', label: 'الكل', count: summary.total },
    { id: 'used', label: 'مستخدم', count: summary.used },
    { id: 'unused', label: 'غير مستخدم', count: summary.unused },
  ];

  return (
    <div className="space-y-5">
      {/* الملخص */}
      <section className={cardCls}>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-bold text-text-primary">الملفات المرفوعة على Cloudinary</h2>
            <p className="mt-0.5 text-xs text-text-secondary">
              الملف «مستخدم» إذا كان رابطه مذكورًا في أي مكان بقاعدة البيانات (دورة، مسار، مقال، صورة مستخدم، محتوى الموقع، مرفقات الدردشة).
            </p>
          </div>
          <button type="button" onClick={load} disabled={loading} className="inline-flex h-9 items-center gap-2 rounded-full border border-glass-white-15 px-4 text-xs font-semibold text-text-secondary hover:bg-glass-white-6 disabled:opacity-50">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> تحديث
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { label: 'كل الملفات', value: fmtNum(summary.total), sub: fmtBytes(summary.totalBytes), color: 'var(--color-accent)' },
            { label: 'مستخدمة', value: fmtNum(summary.used), sub: fmtBytes(summary.usedBytes), color: levelColor('good') },
            { label: 'غير مستخدمة', value: fmtNum(summary.unused), sub: `يمكن توفير ${fmtBytes(summary.unusedBytes)}`, color: levelColor('warn') },
            { label: 'حساب Cloudinary', value: data.cloudUsageBytes !== null ? fmtBytes(data.cloudUsageBytes) : '—', sub: 'الإجمالي حسب Cloudinary', color: 'var(--color-text-muted)' },
          ].map((s) => (
            <div key={s.label} className="rounded-[var(--radius-md)] border border-glass-white-10 p-3" style={{ borderInlineStartWidth: 3, borderInlineStartColor: s.color }}>
              <p className="text-lg font-bold tabular-nums text-text-primary">{s.value}</p>
              <p className="text-[11px] text-text-muted">{s.label}</p>
              <p className="mt-0.5 text-[11px] text-text-secondary">{s.sub}</p>
            </div>
          ))}
        </div>
        {data.truncated && (
          <p className="mt-3 flex items-start gap-2 text-xs" style={{ color: levelColor('warn') }}>
            <Info size={14} className="mt-0.5 shrink-0" /> عدد الملفات كبير، وتم عرض أحدث الملفات فقط (حتى 3000 لكل نوع). احذف ما لا تحتاجه ثم حدّث لعرض الباقي.
          </p>
        )}
        <p className="mt-3 text-[11px] text-text-muted">
          الفحص يشمل قاعدة البيانات فقط؛ ملف يُستخدم داخل كود الموقع مباشرة (مثل صورة مكتوب رابطها في ملف برمجي) سيظهر «غير مستخدم»، فراجع قبل حذفه.
        </p>
      </section>

      {/* الأدوات */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم الملف أو المجلد أو مكان الاستخدام" className={cn(inputCls, 'w-full pr-9')} />
          </div>
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={inputCls} aria-label="نوع الملف">
            <option value="all">كل الأنواع</option>
            {(Object.keys(KIND_LABEL) as StorageFileKind[]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={inputCls} aria-label="الترتيب">
            <option value="new">الأحدث</option>
            <option value="size">الأكبر حجمًا</option>
            <option value="name">الاسم</option>
          </select>
          <div className="inline-flex overflow-hidden rounded-[var(--radius-md)] border border-glass-white-15" role="group" aria-label="طريقة العرض">
            {([['grid', LayoutGrid, 'شبكة'], ['list', ListIcon, 'قائمة']] as const).map(([id, Icon, label]) => (
              <button key={id} type="button" onClick={() => setView(id)} aria-pressed={view === id} title={label} className={cn('flex h-10 w-10 items-center justify-center', view === id ? 'bg-accent/15 text-accent-text' : 'text-text-secondary hover:bg-glass-white-6')}>
                <Icon size={16} />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {usageTabs.map((t) => (
              <button key={t.id} type="button" onClick={() => setUsage(t.id)} className={cn('h-8 rounded-full border px-3 text-xs font-semibold', usage === t.id ? 'border-accent bg-accent/15 text-accent-text' : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6')}>
                {t.label} ({fmtNum(t.count)})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
              <input type="checkbox" checked={allShownSelected} onChange={toggleShown} disabled={shown.length === 0} /> تحديد المعروض
            </label>
            <button
              type="button"
              onClick={() => setSelected(new Set(unusedInList.map((f) => f.key)))}
              disabled={unusedInList.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-glass-white-15 px-3 text-xs font-semibold text-text-secondary hover:bg-glass-white-6 disabled:opacity-40"
            >
              تحديد غير المستخدمة ({fmtNum(unusedInList.length)})
            </button>
          </div>
        </div>

        {selected.size > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-accent/30 bg-accent/10 p-3 text-sm">
            <span className="font-semibold text-text-primary">
              تم تحديد {fmtNum(selected.size)} ({fmtBytes(selectedFiles.reduce((a, f) => a + f.bytes, 0))})
              {selectedFiles.some((f) => f.used) && <span className="ms-2 text-xs font-normal" style={{ color: levelColor('warn') }}>يتضمن ملفات مستخدمة</span>}
            </span>
            <button type="button" onClick={() => runDelete(selectedFiles)} disabled={deleting} className="inline-flex h-9 items-center gap-2 rounded-full bg-error px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50">
              {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} حذف المحدد
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="ms-auto text-xs text-text-muted hover:text-text-primary">
              إلغاء التحديد
            </button>
          </div>
        )}
      </section>

      {/* العرض */}
      {list.length === 0 ? (
        <section className={cardCls}>
          <p className="py-6 text-center text-sm text-text-muted">{data.files.length === 0 ? 'لا توجد ملفات مرفوعة بعد.' : 'لا توجد ملفات تطابق البحث أو التصفية.'}</p>
        </section>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((f) => (
            <article key={f.key} className={cn('group relative overflow-hidden rounded-[var(--radius-lg)] border bg-[var(--color-bg-secondary)]', selected.has(f.key) ? 'border-accent' : 'border-glass-white-10')}>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="block" aria-label={`فتح ${f.name}`}>
                <FileThumb f={f} className="aspect-square w-full" />
              </a>
              <label className="absolute right-2 top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md bg-[var(--color-bg-default)]/85 backdrop-blur">
                <input type="checkbox" checked={selected.has(f.key)} onChange={() => toggle(f.key)} aria-label={`تحديد ${f.name}`} />
              </label>
              <div className="space-y-1.5 p-2.5">
                <div className="flex items-center gap-1.5">
                  <UsageBadge used={f.used} />
                  <span className="text-[10px] text-text-muted">{KIND_LABEL[f.kind]}</span>
                </div>
                <p className="truncate text-xs font-medium text-text-primary" dir="ltr" style={{ textAlign: 'right' }} title={f.publicId}>
                  {f.name}
                </p>
                <p className="text-[11px] text-text-muted">
                  {fmtBytes(f.bytes)} · {fmtDate(f.createdAt)}
                </p>
                {f.used && (
                  <p className="line-clamp-2 text-[11px] text-text-secondary" title={f.usedIn.map((u) => u.label).join('، ')}>
                    {usedInText(f)}
                  </p>
                )}
                <div className="flex items-center gap-1 pt-0.5">
                  <button type="button" onClick={() => copyLink(f)} className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted hover:bg-glass-white-6 hover:text-text-primary" title="نسخ الرابط" aria-label="نسخ الرابط">
                    <Copy size={13} />
                  </button>
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex h-7 w-7 items-center justify-center rounded-md text-text-muted hover:bg-glass-white-6 hover:text-text-primary" title="فتح في تبويب جديد" aria-label="فتح الملف">
                    <ExternalLink size={13} />
                  </a>
                  <button type="button" onClick={() => runDelete([f])} disabled={deleting} className="ms-auto flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold text-error hover:bg-error/10 disabled:opacity-50" aria-label={`حذف ${f.name}`}>
                    <Trash2 size={13} /> حذف
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <section className={cn(cardCls, '!p-0 overflow-hidden')}>
          <ul className="divide-y divide-glass-white-6">
            {shown.map((f) => (
              <li key={f.key} className={cn('flex items-center gap-3 p-3', selected.has(f.key) && 'bg-accent/5')}>
                <input type="checkbox" checked={selected.has(f.key)} onChange={() => toggle(f.key)} aria-label={`تحديد ${f.name}`} />
                <a href={f.url} target="_blank" rel="noopener noreferrer" className="shrink-0" aria-label={`فتح ${f.name}`}>
                  <FileThumb f={f} className="h-12 w-12 rounded-[var(--radius-md)]" />
                </a>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-text-primary" dir="ltr" title={f.publicId}>
                      {f.name}
                    </p>
                    <UsageBadge used={f.used} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    {KIND_LABEL[f.kind]} · {fmtBytes(f.bytes)}
                    {f.width && f.height ? ` · ${fmtNum(f.width)}×${fmtNum(f.height)}` : ''} · {fmtDate(f.createdAt)}
                    {f.folder ? <> · <span dir="ltr">{f.folder}</span></> : null}
                  </p>
                  {f.used && <p className="mt-0.5 truncate text-[11px] text-text-secondary" title={f.usedIn.map((u) => u.label).join('، ')}>يُستخدم في: {usedInText(f, 3)}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" onClick={() => copyLink(f)} className="flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-glass-white-6 hover:text-text-primary" title="نسخ الرابط" aria-label="نسخ الرابط">
                    <Copy size={14} />
                  </button>
                  <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex h-8 w-8 items-center justify-center rounded-md text-text-muted hover:bg-glass-white-6 hover:text-text-primary" title="فتح في تبويب جديد" aria-label="فتح الملف">
                    <ExternalLink size={14} />
                  </a>
                  <button type="button" onClick={() => runDelete([f])} disabled={deleting} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-error/40 px-3 text-[11px] font-semibold text-error hover:bg-error/10 disabled:opacity-50">
                    <Trash2 size={12} /> حذف
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {list.length > shown.length && (
        <div className="flex justify-center">
          <button type="button" onClick={() => setLimit((n) => n + 60)} className="inline-flex h-10 items-center gap-2 rounded-full border border-glass-white-15 px-5 text-sm font-semibold text-text-secondary hover:bg-glass-white-6">
            عرض المزيد ({fmtNum(list.length - shown.length)} متبقٍ)
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================
// 2) الفهارس
// ============================================================
function IndexesTab() {
  const { toast } = useToast();
  const [report, setReport] = useState<IndexesReportDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [dropping, setDropping] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'cleanup' | 'unused'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getIndexesReport();
    setLoading(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    setReport(res.data);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async () => {
    setCreating(true);
    const res = await createMissingIndexes();
    setCreating(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    if (res.data.failed.length) toast(`تعذّر إنشاء فهارس في: ${res.data.failed.map((f) => f.collection).join('، ')} — ${res.data.failed[0].error}`, 'error');
    else toast(`تم إنشاء ${res.data.created} فهرس بنجاح`, 'success');
    load();
  };

  const handleDrop = async (collection: string, name: string) => {
    if (!window.confirm(`حذف الفهرس «${name}» من «${collection}»؟ لن تُحذف أي بيانات، لكن الاستعلامات التي تعتمد عليه قد تبطؤ.`)) return;
    setDropping(`${collection}/${name}`);
    const res = await dropIndex(collection, name);
    setDropping(null);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    toast('تم حذف الفهرس', 'success');
    load();
  };

  const list = useMemo(() => {
    if (!report) return [];
    if (filter === 'cleanup') return report.indexes.filter((i) => i.redundantOf || !i.declared);
    if (filter === 'unused') return report.indexes.filter((i) => i.ops === 0 && i.name !== '_id_');
    return report.indexes;
  }, [report, filter]);

  if (loading && !report) return <p className="flex items-center gap-2 text-sm text-text-secondary"><Loader2 size={16} className="animate-spin" /> جاري قراءة الفهارس...</p>;
  if (!report) return null;

  const reclaimable = report.indexes.filter((i) => i.droppable && (i.redundantOf || !i.declared)).reduce((a, i) => a + i.size, 0);

  return (
    <div className="space-y-5">
      <section className={cn(cardCls, report.missing.length ? 'border-[var(--gold)]/50' : '')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            {report.missing.length ? <AlertTriangle className="mt-0.5 shrink-0" size={20} style={{ color: levelColor('warn') }} /> : <CheckCircle2 className="mt-0.5 shrink-0" size={20} style={{ color: levelColor('good') }} />}
            <div>
              <h2 className="font-bold text-text-primary">
                {report.missing.length ? `${report.missing.length} فهرس ناقص في القاعدة` : 'كل الفهارس المطلوبة موجودة'}
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                الفهرس يجعل القاعدة تصل للبيانات مباشرة بدل مسح المجموعة كلها — غيابه من أكبر أسباب بطء الموقع مع زيادة الطلاب والرسائل.
              </p>
            </div>
          </div>
          {report.missing.length > 0 && (
            <button
              type="button"
              onClick={handleCreate}
              disabled={creating}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-br from-accent-500 to-accent-600 px-5 text-sm font-bold text-white disabled:opacity-60"
            >
              {creating ? <Loader2 size={15} className="animate-spin" /> : <Wrench size={15} />} إنشاء الفهارس الناقصة
            </button>
          )}
        </div>
        {report.missing.length > 0 && (
          <ul className="mt-3 grid gap-1.5 text-xs text-text-secondary sm:grid-cols-2">
            {report.missing.map((m, i) => (
              <li key={i} className="flex items-center gap-2 rounded-md bg-glass-white-6 px-2.5 py-1.5">
                <span className="font-semibold text-text-primary" dir="ltr">{m.collection}</span>
                <span>{m.keys}</span>
                {m.unique && <Badge tone="info">فريد</Badge>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-[11px] text-text-muted">إنشاء الفهرس آمن ولا يحذف أي بيانات. على مجموعات كبيرة قد يستغرق ثوانٍ.</p>
      </section>

      <section className={cardCls}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-text-primary">الفهارس الحالية ({report.indexes.length})</h2>
          <div className="flex flex-wrap gap-2">
            {([
              ['all', 'الكل'],
              ['cleanup', 'مكرر / قديم'],
              ['unused', 'غير مستخدم'],
            ] as const).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setFilter(id)} className={cn('h-8 rounded-full border px-3 text-xs font-semibold', filter === id ? 'border-accent bg-accent/15 text-accent-text' : 'border-glass-white-10 text-text-secondary hover:bg-glass-white-6')}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {reclaimable > 0 && <p className="mb-3 text-xs text-text-secondary">حذف الفهارس المكررة/القديمة يوفّر نحو <b className="text-text-primary">{fmtBytes(reclaimable)}</b> ويسرّع عمليات الكتابة.</p>}
        {!report.statsAvailable && <p className="mb-3 text-xs text-text-muted">إحصاءات استخدام الفهارس غير متاحة في الخطة الحالية.</p>}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-glass-white-10 text-xs text-text-muted">
                <th className="py-2 text-right font-semibold">المجموعة</th>
                <th className="py-2 text-right font-semibold">المفاتيح</th>
                <th className="py-2 text-right font-semibold">الحجم</th>
                <th className="py-2 text-right font-semibold">الاستخدام</th>
                <th className="py-2 text-right font-semibold">الحالة</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={`${i.collection}/${i.name}`} className="border-b border-glass-white-6 align-top last:border-0">
                  <td className="py-2.5 font-medium text-text-primary" dir="ltr" style={{ textAlign: 'right' }}>{i.collection}</td>
                  <td className="py-2.5 text-text-secondary">
                    <span>{i.keys}</span>
                    <span className="block text-[10px] text-text-muted" dir="ltr" style={{ textAlign: 'right' }}>{i.name}</span>
                  </td>
                  <td className="py-2.5 tabular-nums text-text-secondary">{fmtBytes(i.size)}</td>
                  <td className="py-2.5 text-xs tabular-nums text-text-secondary">{i.ops === null ? '—' : `${fmtNum(i.ops)} مرة`}</td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {i.unique && <Badge tone="info">فريد</Badge>}
                      {i.ttlSeconds !== null && <Badge tone="info">حذف تلقائي</Badge>}
                      {i.partial && <Badge tone="info">جزئي</Badge>}
                      {i.redundantOf && <Badge tone="warn">مكرر (مغطّى بـ {i.redundantOf})</Badge>}
                      {!i.declared && <Badge tone="warn">قديم — غير معرّف في الكود</Badge>}
                      {i.declared && i.ops === 0 && i.name !== '_id_' && <Badge>لم يُستخدم بعد</Badge>}
                    </div>
                  </td>
                  <td className="py-2.5 text-left">
                    {i.droppable && (
                      <button
                        type="button"
                        onClick={() => handleDrop(i.collection, i.name)}
                        disabled={dropping === `${i.collection}/${i.name}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-error/40 px-3 text-[11px] font-semibold text-error hover:bg-error/10 disabled:opacity-50"
                      >
                        {dropping === `${i.collection}/${i.name}` ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} حذف
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-sm text-text-muted">لا توجد فهارس في هذا التصنيف</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ============================================================
// 3) فحص السرعة
// ============================================================
function SpeedTab() {
  const { toast } = useToast();
  const [running, setRunning] = useState(false);
  const [latency, setLatency] = useState<LatencyDTO | null>(null);
  const [checks, setChecks] = useState<QueryCheckDTO[] | null>(null);

  const run = async () => {
    setRunning(true);
    const [l, c] = await Promise.all([runLatencyTest(), runQueryDiagnostics()]);
    setRunning(false);
    if (l.success) setLatency(l.data);
    else toast(l.error, 'error');
    if (c.success) setChecks(c.data);
    else toast(c.error, 'error');
  };

  const bad = checks?.filter((c) => c.level === 'bad').length ?? 0;
  const warn = checks?.filter((c) => c.level === 'warn').length ?? 0;

  return (
    <div className="space-y-5">
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-text-primary">شخّص بطء الموقع</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-text-secondary">
              يقيس زمن الاتصال بالقاعدة، ثم يفحص كيف تنفّذ القاعدة أهم استعلامات الموقع (شارة الدردشة، الإشعارات، لوحة القيادة...) ويخبرك أيّها يمسح المجموعة كلها بدل استخدام فهرس. الفحص قراءة فقط ولا يغيّر شيئًا.
            </p>
          </div>
          <button type="button" onClick={run} disabled={running} className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-br from-accent-500 to-accent-600 px-5 text-sm font-bold text-white disabled:opacity-60">
            {running ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />} {checks ? 'إعادة الفحص' : 'ابدأ الفحص'}
          </button>
        </div>
      </section>

      {latency && (
        <section className={cardCls} style={{ borderColor: `color-mix(in srgb, ${levelColor(latency.verdict)} 45%, transparent)` }}>
          <h3 className="mb-2 flex items-center gap-2 font-bold text-text-primary"><Gauge size={16} style={{ color: levelColor(latency.verdict) }} /> زمن الاتصال بالقاعدة</h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div><p className="text-2xl font-extrabold tabular-nums text-text-primary">{latency.pingAvgMs} <span className="text-xs font-semibold text-text-muted">م.ث</span></p><p className="text-[11px] text-text-muted">متوسط الاستجابة (ping)</p></div>
            <div><p className="text-2xl font-extrabold tabular-nums text-text-primary">{latency.indexedReadMs} <span className="text-xs font-semibold text-text-muted">م.ث</span></p><p className="text-[11px] text-text-muted">قراءة بفهرس</p></div>
            <div><p className="truncate text-sm font-bold text-text-primary" dir="ltr" style={{ textAlign: 'right' }}>{latency.host}</p><p className="text-[11px] text-text-muted">سيرفر القاعدة</p></div>
            <div><p className="text-sm font-bold text-text-primary" dir="ltr" style={{ textAlign: 'right' }}>{latency.region ?? '—'}</p><p className="text-[11px] text-text-muted">منطقة سيرفر الموقع</p></div>
          </div>
          <p className="mt-3 text-sm text-text-secondary">{latency.advice}</p>
        </section>
      )}

      {checks && (
        <section className={cardCls}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-text-primary">خطط تنفيذ الاستعلامات</h3>
            <div className="flex gap-2">
              {bad > 0 && <Badge tone="bad">{bad} بطيء</Badge>}
              {warn > 0 && <Badge tone="warn">{warn} يحتاج مراجعة</Badge>}
              {bad === 0 && warn === 0 && <Badge tone="good">كلها سليمة</Badge>}
            </div>
          </div>
          <ul className="divide-y divide-glass-white-6">
            {checks.map((c) => (
              <li key={c.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-text-primary">{c.label}</p>
                  <p className="text-[11px] text-text-muted">
                    <span dir="ltr">{c.stage}</span>
                    {c.indexName ? <> • فهرس <span dir="ltr">{c.indexName}</span></> : null}
                    {' • '}فحص {fmtNum(c.docsExamined)} مستند لإرجاع {fmtNum(c.returned)} • {c.ms} م.ث
                    {c.hasSort ? ' • ترتيب في الذاكرة' : ''}
                  </p>
                  {c.level !== 'good' && <p className="mt-0.5 text-[11px]" style={{ color: levelColor(c.level) }}>{c.advice}</p>}
                </div>
                <Badge tone={c.level}>{c.level === 'good' ? 'سليم' : c.level === 'warn' ? 'مراجعة' : 'بطيء'}</Badge>
              </li>
            ))}
          </ul>
          {(bad > 0 || warn > 0) && (
            <p className="mt-3 text-xs text-text-secondary">
              الحل الأسرع: من تبويب «الفهارس» اضغط «إنشاء الفهارس الناقصة» ثم أعد الفحص.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

// ============================================================
// 4) تنظيف السجلات
// ============================================================
const TASKS: { id: StorageCleanupTaskId; label: string; hint: string; min: number; def: number }[] = [
  { id: 'activity_logs', label: 'سجل نشاط الطلاب اليومي', hint: 'يُستخدم فقط لحساب التتابع اليومي (streak)؛ القديم جدًا لا يؤثر.', min: 60, def: 365 },
  { id: 'closed_reports', label: 'بلاغات الدردشة المغلقة', hint: 'البلاغات التي تمت معالجتها أو رفضها فقط. المفتوحة لا تُمس.', min: 14, def: 90 },
  { id: 'unpaid_orders', label: 'طلبات الدفع غير المكتملة', hint: 'المعلّقة والفاشلة فقط. الطلبات المدفوعة لا تُمس أبدًا.', min: 7, def: 30 },
  { id: 'impersonation_logs', label: 'سجل الدخول بحساب طالب', hint: 'سجل تدقيق للجلسات المنتهية. احتفظ به مدة تناسب سياستك.', min: 30, def: 180 },
];

function CleanupTab() {
  return (
    <div className="space-y-4">
      <section className="flex items-start gap-2 rounded-[var(--radius-md)] border border-glass-white-10 bg-glass-white-6 px-3 py-2.5 text-sm text-text-secondary">
        <Info size={16} className="mt-0.5 shrink-0 text-accent" />
        <span>
          كل عملية تبدأ بمعاينة العدد والمساحة المتوقع توفيرها. الحذف نهائي ولا يمكن التراجع. لحذف رسائل الدردشة وملفاتها استخدم صفحة «حذف سجل الدردشة».
        </span>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        {TASKS.map((t) => (
          <CleanupCard key={t.id} task={t} />
        ))}
      </div>
    </div>
  );
}

function CleanupCard({ task }: { task: (typeof TASKS)[number] }) {
  const { toast } = useToast();
  const [days, setDays] = useState(task.def);
  const [preview, setPreview] = useState<StorageCleanupPreviewDTO | null>(null);
  const [busy, setBusy] = useState<'preview' | 'run' | null>(null);

  const handlePreview = async () => {
    setBusy('preview');
    const res = await previewStorageCleanup(task.id, days);
    setBusy(null);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    setPreview(res.data);
  };

  const handleRun = async () => {
    if (!preview || preview.count === 0) return;
    if (!window.confirm(`سيتم حذف ${fmtNum(preview.count)} سجل نهائيًا من «${task.label}». هل أنت متأكد؟`)) return;
    setBusy('run');
    let total = 0;
    for (let guard = 0; guard < 100; guard++) {
      const res = await runStorageCleanup(task.id, days);
      if (!res.success) {
        toast(res.error, 'error');
        break;
      }
      total += res.data.deleted;
      if (res.data.done) break;
    }
    setBusy(null);
    toast(`تم حذف ${fmtNum(total)} سجل`, 'success');
    setPreview(null);
  };

  return (
    <section className={cardCls}>
      <h3 className="font-bold text-text-primary">{task.label}</h3>
      <p className="mt-0.5 mb-3 text-xs text-text-secondary">{task.hint}</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-text-secondary">
          أقدم من (يوم)
          <input
            type="number"
            min={task.min}
            max={3650}
            value={days}
            onChange={(e) => {
              setDays(Math.max(0, Math.floor(Number(e.target.value) || 0)));
              setPreview(null);
            }}
            className={cn(inputCls, 'mt-1 block w-28')}
          />
        </label>
        <button type="button" onClick={handlePreview} disabled={busy !== null || days < task.min} className="inline-flex h-10 items-center gap-2 rounded-full border border-accent px-5 text-sm font-semibold text-accent-text hover:bg-accent/10 disabled:opacity-50">
          {busy === 'preview' ? <Loader2 size={15} className="animate-spin" /> : <ArrowDownUp size={15} />} معاينة
        </button>
      </div>
      {days < task.min && <p className="mt-2 text-[11px] text-error">الحد الأدنى {task.min} يومًا حمايةً للبيانات الحديثة.</p>}

      {preview && (
        <div className="mt-3 rounded-[var(--radius-md)] border border-error/40 bg-error/5 p-3">
          {preview.count === 0 ? (
            <p className="text-sm text-text-muted">لا توجد سجلات مطابقة.</p>
          ) : (
            <>
              <p className="text-sm text-text-primary">
                سيُحذف <b>{fmtNum(preview.count)}</b> سجل، ويوفّر نحو <b>{fmtBytes(preview.estimatedBytes)}</b>.
              </p>
              <button type="button" onClick={handleRun} disabled={busy !== null} className="mt-2 inline-flex h-10 items-center gap-2 rounded-full bg-error px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
                {busy === 'run' ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} حذف نهائي
              </button>
              {busy === 'run' && <p className="mt-2 text-xs text-text-muted">جاري الحذف... لا تغلق الصفحة</p>}
            </>
          )}
        </div>
      )}
    </section>
  );
}
