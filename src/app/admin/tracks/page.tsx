'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import {
  getAllTracksForAdmin,
  createTrack,
  updateTrack,
  deleteTrack,
  deleteTracks,
  moveTrack,
  duplicateTrack,
  setTracksPublished,
  setTrackFeatured,
  type TrackInput,
  type TrackType,
} from '@/actions/tracks';
import { getCoursesFromDB } from '@/actions/course';
import { Button } from '@/components/ui';
import { TrackCard } from '@/components/features/TrackCard';
import type { TrackCardType } from '@/actions/tracks';
import { formatMinutes, parseMinutes } from '@/lib/track-utils';
import { priceAfterPercent } from '@/lib/promo-pricing';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Star,
  Copy,
  Link2,
  ExternalLink,
  Search,
  AlertTriangle,
  Check,
  Clock,
  Image as ImageIcon,
  Layers,
  PlayCircle,
  Route as RouteIcon,
  Upload,
} from 'lucide-react';

type FormMode = 'idle' | 'add' | 'edit';
type StatusFilter = 'all' | 'published' | 'draft' | 'featured';
type CourseOption = { slug: string; title: string; price: number; duration: string; lessons: number; minutes: number };
type Notice = { type: 'success' | 'error'; text: string } | null;

const emptyForm: TrackInput = {
  title: '',
  slug: '',
  description: '',
  image: '',
  level: '',
  courseSlugs: [],
  outcomes: [],
  price: 0,
  priceUSD: 0,
  discountPercent: 0,
  discountEndsAt: '',
  isFeatured: false,
  isPublished: true,
};

const inputCls =
  'w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm';

const iconBtn =
  'w-9 h-9 flex items-center justify-center rounded-[var(--radius-md)] text-text-muted hover:text-text-primary disabled:opacity-30';

const DESC_MAX = 300;

const fmt = (n: number) => n.toLocaleString('ar-EG');

/** مدى اكتمال بيانات المسار (يساعد المدير على ألّا ينشر مسارًا ناقصًا) */
function readiness(t: TrackType): { percent: number; missing: string[] } {
  const checks: [boolean, string][] = [
    [!!t.image, 'صورة'],
    [t.description.trim().length >= 40, 'وصف (40 حرفًا على الأقل)'],
    [t.coursesCount > 0, 'دورات'],
    [!!t.level, 'المستوى'],
    [t.outcomes.length >= 3, '3 نقاط تعلّم'],
    [t.price > 0, 'السعر'],
  ];
  const passed = checks.filter(([ok]) => ok).length;
  return { percent: Math.round((passed / checks.length) * 100), missing: checks.filter(([ok]) => !ok).map(([, label]) => label) };
}

/** هل تغيّرت بيانات النموذج عن نسخته الأصلية؟ (لتنبيه المدير قبل الإغلاق) */
function sameForm(a: TrackInput, b: TrackInput) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export default function AdminTracksPage() {
  const [tracks, setTracks] = useState<TrackType[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<FormMode>('idle');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TrackInput>(emptyForm);
  const [initialForm, setInitialForm] = useState<TrackInput>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // البحث والتصفية
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [courseQuery, setCourseQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [newOutcome, setNewOutcome] = useState('');
  const formRef = useRef<HTMLDivElement>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flash = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(null), 4000);
  };

  const load = () => {
    setLoading(true);
    getAllTracksForAdmin().then((data) => {
      setTracks(data);
      setSelected((prev) => new Set([...prev].filter((id) => data.some((t) => t._id === id))));
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
    getCoursesFromDB({ sort: 'title-asc' }).then((list) =>
      setCourses(
        list.map((c) => ({
          slug: c.slug,
          title: c.title,
          price: Number(c.price) || 0,
          duration: c.duration ?? '',
          lessons: (c.curriculum ?? []).reduce((n, sec) => n + (sec.lessons?.length ?? 0), 0),
          minutes: parseMinutes(c.duration),
        }))
      )
    );
    return () => {
      if (noticeTimer.current) clearTimeout(noticeTimer.current);
    };
  }, []);

  // ── إحصائيات ──
  const stats = useMemo(
    () => ({
      total: tracks.length,
      published: tracks.filter((t) => t.isPublished).length,
      drafts: tracks.filter((t) => !t.isPublished).length,
      featured: tracks.filter((t) => t.isFeatured).length,
      courses: new Set(tracks.flatMap((t) => t.courseSlugs)).size,
    }),
    [tracks]
  );

  const courseBySlug = useMemo(() => new Map(courses.map((c) => [c.slug, c])), [courses]);

  // ── تصفية القائمة ──
  const filtersActive = query.trim() !== '' || status !== 'all';
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks.filter((t) => {
      if (status === 'published' && !t.isPublished) return false;
      if (status === 'draft' && t.isPublished) return false;
      if (status === 'featured' && !t.isFeatured) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q) || t.level.toLowerCase().includes(q);
    });
  }, [tracks, query, status]);

  const allVisibleSelected = visible.length > 0 && visible.every((t) => selected.has(t._id));

  const toggleSelect = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleSelectAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visible.forEach((t) => next.delete(t._id));
      else visible.forEach((t) => next.add(t._id));
      return next;
    });

  // ── النموذج ──
  const openForm = () => setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);

  const startAdd = () => {
    setForm(emptyForm);
    setInitialForm(emptyForm);
    setEditingId(null);
    setSlugTouched(false);
    setMode('add');
    setError('');
    setCourseQuery('');
    setNewOutcome('');
    openForm();
  };

  const startEdit = (t: TrackType) => {
    const next: TrackInput = {
      title: t.title,
      slug: t.slug,
      description: t.description,
      image: t.image,
      level: t.level,
      courseSlugs: t.courseSlugs,
      outcomes: t.outcomes,
      price: t.price,
      priceUSD: t.priceUSD ?? 0,
      discountPercent: t.discountPercent,
      discountEndsAt: t.discountEndsAt ? t.discountEndsAt.slice(0, 10) : '',
      isFeatured: t.isFeatured,
      isPublished: t.isPublished,
    };
    setForm(next);
    setInitialForm(next);
    setEditingId(t._id);
    setSlugTouched(true);
    setMode('edit');
    setError('');
    setCourseQuery('');
    setNewOutcome('');
    openForm();
  };

  const cancel = (force = false) => {
    if (!force && mode !== 'idle' && !sameForm(form, initialForm) && !confirm('لديك تعديلات غير محفوظة. هل تريد إغلاق النموذج وتجاهلها؟')) {
      return;
    }
    setMode('idle');
    setEditingId(null);
    setError('');
  };

  const toggleCourse = (slug: string) =>
    setForm((f) => ({
      ...f,
      courseSlugs: f.courseSlugs.includes(slug) ? f.courseSlugs.filter((s) => s !== slug) : [...f.courseSlugs, slug],
    }));

  const moveCourse = (index: number, dir: -1 | 1) =>
    setForm((f) => {
      const next = [...f.courseSlugs];
      const j = index + dir;
      if (j < 0 || j >= next.length) return f;
      [next[index], next[j]] = [next[j], next[index]];
      return { ...f, courseSlugs: next };
    });

  const addOutcome = () => {
    const v = newOutcome.trim();
    if (!v) return;
    setForm((f) => ((f.outcomes ?? []).includes(v) ? f : { ...f, outcomes: [...(f.outcomes ?? []), v] }));
    setNewOutcome('');
  };

  const removeOutcome = (index: number) =>
    setForm((f) => ({ ...f, outcomes: (f.outcomes ?? []).filter((_, i) => i !== index) }));

  // قيمة دورات المسار منفصلة مقابل سعر المسار
  const valueSummary = useMemo(() => {
    const picked = form.courseSlugs.map((s) => courseBySlug.get(s)).filter((c): c is CourseOption => !!c);
    const totalValue = picked.reduce((sum, c) => sum + c.price, 0);
    const missing = form.courseSlugs.filter((s) => !courseBySlug.has(s));
    const price = Number(form.price) || 0;
    const pct = Number(form.discountPercent) || 0;
    const finalPrice = price > 0 && pct > 0 ? priceAfterPercent(price, pct) : price;
    const saving = totalValue > 0 && finalPrice > 0 ? totalValue - finalPrice : 0;
    return { totalValue, missing, finalPrice, saving };
  }, [form.courseSlugs, form.price, form.discountPercent, courseBySlug]);

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return q ? courses.filter((c) => c.title.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)) : courses;
  }, [courses, courseQuery]);

  const formWarnings = useMemo(() => {
    const w: string[] = [];
    if (form.isPublished && form.courseSlugs.length === 0) w.push('المسار منشور لكن بلا دورات؛ سيظهر فارغًا للزوار.');
    if (form.isPublished && !form.image.trim()) w.push('لا توجد صورة للمسار؛ سيظهر بطاقة بلا غلاف.');
    if (valueSummary.missing.length > 0)
      w.push(`${fmt(valueSummary.missing.length)} من الدورات المضافة لم تعد موجودة (ستُتجاهل في صفحة المسار).`);
    if ((form.priceUSD ?? 0) === 0 && (form.price ?? 0) > 0) w.push('لم يُحدَّد سعر بالدولار؛ سيرى الزوار الأجانب سعر الجنيه فقط.');
    if (valueSummary.saving < 0) w.push('سعر المسار أعلى من مجموع أسعار دوراته منفصلة.');
    return w;
  }, [form, valueSummary]);

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('اختر ملف صورة (JPG أو PNG أو WEBP)');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && json.url) setForm((f) => ({ ...f, image: json.url as string }));
      else setError(json.error || 'تعذّر رفع الصورة');
    } catch {
      setError('تعذّر رفع الصورة');
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  // معاينة البطاقة كما ستظهر للزوار (تُحسب من بيانات النموذج الحالية)
  const previewTrack = useMemo<TrackCardType>(() => {
    const found = form.courseSlugs.map((s) => courseBySlug.get(s)).filter((c): c is CourseOption => !!c);
    const price = Math.max(0, Number(form.price) || 0);
    const usd = Math.max(0, Number(form.priceUSD) || 0);
    const pct = Math.min(99, Math.max(0, Number(form.discountPercent) || 0));
    const ends = form.discountEndsAt ? new Date(form.discountEndsAt) : null;
    const endsValid = !!ends && !Number.isNaN(ends.getTime());
    const active = pct > 0 && price > 0 && (!endsValid || (ends as Date).getTime() > Date.now());
    return {
      _id: 'preview',
      title: form.title.trim(),
      slug: (form.slug || form.title || 'preview').trim(),
      description: form.description.trim().slice(0, DESC_MAX),
      image: form.image.trim(),
      level: form.level.trim(),
      courseSlugs: form.courseSlugs,
      coursesCount: found.length,
      price,
      priceUSD: usd > 0 ? usd : undefined,
      discountPercent: pct,
      discountEndsAt: endsValid ? (ends as Date).toISOString() : '',
      finalPrice: active ? priceAfterPercent(price, pct) : price,
      finalPriceUSD: usd > 0 ? (active ? priceAfterPercent(usd, pct) : usd) : undefined,
      discountActive: active,
      outcomes: form.outcomes ?? [],
      isFeatured: form.isFeatured === true,
      isPublished: form.isPublished,
      order: 0,
      updatedAt: '',
      totalLessons: found.reduce((n, c) => n + c.lessons, 0),
      totalMinutes: found.reduce((n, c) => n + c.minutes, 0),
      coursesValue: found.reduce((n, c) => n + c.price, 0),
      coursesValueUSD: 0,
      route: found.map((c) => ({ slug: c.slug, title: c.title })),
    };
  }, [form, courseBySlug]);

  const handleSave = async () => {
    if (!form.title.trim()) {
      setError('عنوان المسار مطلوب');
      return;
    }
    setSaving(true);
    setError('');

    const payload: TrackInput = {
      ...form,
      title: form.title.trim(),
      slug: (form.slug || form.title).trim(),
      description: form.description.trim().slice(0, DESC_MAX),
      image: form.image.trim(),
      level: form.level.trim(),
    };

    const result =
      mode === 'edit' && editingId ? await updateTrack(editingId, payload) : await createTrack(payload);

    setSaving(false);
    if (result.success) {
      flash('success', mode === 'edit' ? 'تم حفظ التعديلات' : 'تم إنشاء المسار');
      cancel(true);
      load();
    } else {
      setError(result.error || 'حدث خطأ أثناء الحفظ');
    }
  };

  // ── إجراءات القائمة ──
  const handleDelete = async (t: TrackType) => {
    if (!confirm(`هل أنت متأكد من حذف «${t.title}»؟ (الدورات نفسها لن تتأثر)`)) return;
    setBusyId(t._id);
    const result = await deleteTrack(t._id);
    setBusyId(null);
    if (result.success) {
      flash('success', 'تم حذف المسار');
      load();
    } else flash('error', result.error || 'حدث خطأ أثناء الحذف');
  };

  const handleTogglePublish = async (t: TrackType) => {
    setBusyId(t._id);
    const result = await updateTrack(t._id, { isPublished: !t.isPublished });
    setBusyId(null);
    if (result.success) {
      flash('success', t.isPublished ? 'تم إخفاء المسار' : 'تم نشر المسار');
      load();
    } else flash('error', result.error || 'حدث خطأ');
  };

  const handleToggleFeatured = async (t: TrackType) => {
    setBusyId(t._id);
    const result = await setTrackFeatured(t._id, !t.isFeatured);
    setBusyId(null);
    if (result.success) load();
    else flash('error', result.error || 'حدث خطأ');
  };

  const handleDuplicate = async (t: TrackType) => {
    setBusyId(t._id);
    const result = await duplicateTrack(t._id);
    setBusyId(null);
    if (result.success) {
      flash('success', 'تم إنشاء نسخة كمسودة');
      load();
    } else flash('error', result.error || 'حدث خطأ أثناء النسخ');
  };

  const handleMove = async (id: string, dir: 'up' | 'down') => {
    setBusyId(id);
    const result = await moveTrack(id, dir);
    setBusyId(null);
    if (result.success) load();
    else flash('error', result.error || 'حدث خطأ');
  };

  const handleCopyLink = async (t: TrackType) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/tracks/${encodeURIComponent(t.slug)}`);
      flash('success', 'تم نسخ رابط المسار');
    } catch {
      flash('error', 'تعذّر نسخ الرابط');
    }
  };

  const handleBulkPublish = async (publish: boolean) => {
    const ids = [...selected];
    if (!ids.length) return;
    const result = await setTracksPublished(ids, publish);
    if (result.success) {
      flash('success', publish ? `تم نشر ${fmt(ids.length)} مسار` : `تم إخفاء ${fmt(ids.length)} مسار`);
      setSelected(new Set());
      load();
    } else flash('error', result.error || 'حدث خطأ');
  };

  const handleBulkDelete = async () => {
    const ids = [...selected];
    if (!ids.length) return;
    if (!confirm(`سيتم حذف ${fmt(ids.length)} مسار نهائيًا (الدورات نفسها لن تتأثر). هل أنت متأكد؟`)) return;
    const result = await deleteTracks(ids);
    if (result.success) {
      flash('success', `تم حذف ${fmt(ids.length)} مسار`);
      setSelected(new Set());
      load();
    } else flash('error', result.error || 'حدث خطأ');
  };

  const titleOf = (slug: string) => courseBySlug.get(slug)?.title ?? slug;

  const statCards = [
    { label: 'كل المسارات', value: stats.total },
    { label: 'منشورة', value: stats.published },
    { label: 'مسودات', value: stats.drafts },
    { label: 'مميّزة', value: stats.featured },
    { label: 'دورات مستخدمة', value: stats.courses },
  ];

  const filterTabs: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'published', label: 'منشورة' },
    { id: 'draft', label: 'مسودات' },
    { id: 'featured', label: 'مميّزة' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">المسارات</h1>
          <p className="text-text-secondary text-sm">
            تحكم في مسارات التعلّم الظاهرة في صفحة المسارات: أضف مسارًا، اختر دوراته ورتّبها، ومَيِّز أهمها، وانشره أو أخفِه.
          </p>
        </div>
        {mode === 'idle' && (
          <Button onClick={startAdd} icon={<Plus size={16} />}>
            إضافة مسار جديد
          </Button>
        )}
      </div>

      {/* ── إشعار ── */}
      {notice && (
        <div
          role="status"
          className={
            'mb-4 p-3 rounded-[var(--radius-md)] text-sm flex items-center gap-2 ' +
            (notice.type === 'success' ? 'bg-success/10 text-success' : 'bg-error/10 text-error')
          }
        >
          {notice.type === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}
          {notice.text}
        </div>
      )}

      {/* ── إحصائيات ── */}
      {mode === 'idle' && !loading && tracks.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          {statCards.map((s) => (
            <div
              key={s.label}
              className="bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-4"
            >
              <p className="text-2xl font-bold text-text-primary">{fmt(s.value)}</p>
              <p className="text-text-muted text-xs mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {mode !== 'idle' && (
        <div
          ref={formRef}
          className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 mb-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-text-primary">{mode === 'edit' ? 'تعديل المسار' : 'مسار جديد'}</h2>
            <button onClick={() => cancel()} className="text-text-muted hover:text-text-primary" aria-label="إغلاق">
              <X size={18} />
            </button>
          </div>

          {error && <div className="mb-4 p-3 rounded-[var(--radius-md)] bg-error/10 text-error text-sm">{error}</div>}

          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">عنوان المسار</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : title }));
                }}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">الرابط (slug)</label>
              <input
                type="text"
                dir="ltr"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm({ ...form, slug: e.target.value });
                }}
                placeholder="clothing-brand-track"
                className={inputCls}
              />
              <p className="text-text-muted text-xs mt-1">يظهر في الرابط: /tracks/{form.slug || '...'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">المستوى</label>
              <input
                type="text"
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                placeholder="مثال: من الصفر حتى الاحتراف"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">صورة المسار</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="الصق رابطًا أو ارفع صورة"
                  className={inputCls}
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  icon={uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                >
                  {uploading ? 'جاري الرفع' : 'رفع'}
                </Button>
              </div>
              <p className="text-text-muted text-xs mt-1">يُفضَّل صورة أفقية 16:9 (مثل 1280×720) لتظهر كاملة في البطاقة.</p>
              {form.image.trim() && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.image.trim()}
                  alt="معاينة صورة المسار"
                  className="mt-2 h-24 w-auto rounded-[var(--radius-md)] border border-glass-white-10 object-cover"
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                  onLoad={(e) => ((e.currentTarget as HTMLImageElement).style.display = '')}
                />
              )}
            </div>
          </div>

          {/* ── السعر والخصم ── */}
          <div className="mb-4 p-4 rounded-[var(--radius-md)] border border-glass-white-10">
            <h3 className="text-sm font-semibold text-text-primary mb-3">السعر والخصم</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">السعر (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  value={form.price ?? 0}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">السعر ($) للأجانب</label>
                <input
                  type="number"
                  min={0}
                  value={form.priceUSD ?? 0}
                  onChange={(e) => setForm({ ...form, priceUSD: Number(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">نسبة الخصم %</label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={form.discountPercent ?? 0}
                  onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-1.5">ينتهي الخصم في</label>
                <input
                  type="date"
                  dir="ltr"
                  value={form.discountEndsAt ?? ''}
                  onChange={(e) => setForm({ ...form, discountEndsAt: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <p className="text-text-muted text-xs mt-2">
              {(form.price ?? 0) > 0 && (form.discountPercent ?? 0) > 0
                ? `السعر بعد الخصم: ${priceAfterPercent(form.price ?? 0, form.discountPercent ?? 0)} ج.م (بدلًا من ${form.price} ج.م)`
                : 'اترك السعر 0 لإخفائه، واترك نسبة الخصم 0 لعدم تطبيق خصم. اترك تاريخ الانتهاء فارغًا ليستمر الخصم دون نهاية.'}
            </p>
            {valueSummary.totalValue > 0 && (
              <p className="text-xs mt-1.5 text-text-secondary">
                مجموع أسعار الدورات منفصلة: {fmt(valueSummary.totalValue)} ج.م
                {valueSummary.saving > 0 && (
                  <span className="text-success">
                    {' '}
                    · يوفّر الطالب {fmt(valueSummary.saving)} ج.م عند شراء المسار
                  </span>
                )}
              </p>
            )}
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-text-secondary">الوصف</label>
              <span className={'text-xs ' + (form.description.length > DESC_MAX ? 'text-error' : 'text-text-muted')}>
                {fmt(form.description.length)}/{fmt(DESC_MAX)}
              </span>
            </div>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className={inputCls}
            />
          </div>

          {/* ── ماذا سيتعلّم الطالب ── */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-text-secondary mb-1.5">
              ماذا سيتعلّم الطالب؟ ({fmt((form.outcomes ?? []).length)})
            </label>
            {(form.outcomes ?? []).length > 0 && (
              <ul className="mb-2 space-y-1.5">
                {(form.outcomes ?? []).map((o, i) => (
                  <li
                    key={`${o}-${i}`}
                    className="flex items-center gap-2 p-2 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10 text-sm"
                  >
                    <Check size={14} className="text-success shrink-0" />
                    <span className="flex-1 text-text-primary">{o}</span>
                    <button
                      type="button"
                      onClick={() => removeOutcome(i)}
                      className="w-7 h-7 flex items-center justify-center rounded-md text-error hover:bg-error/10"
                      aria-label="حذف النقطة"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={newOutcome}
                onChange={(e) => setNewOutcome(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addOutcome();
                  }
                }}
                placeholder="مثال: تبني علامتك التجارية من الفكرة إلى أول تشكيلة"
                className={inputCls}
              />
              <Button type="button" variant="outline" onClick={addOutcome} disabled={!newOutcome.trim()}>
                إضافة
              </Button>
            </div>
            <p className="text-text-muted text-xs mt-1">تظهر هذه النقاط في صفحة المسار للزوار (حتى 20 نقطة).</p>
          </div>

          {/* ── دورات المسار ── */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-text-secondary mb-1.5">
              دورات المسار ({fmt(form.courseSlugs.length)})
            </label>

            {form.courseSlugs.length > 0 && (
              <ol className="mb-3 space-y-2">
                {form.courseSlugs.map((slug, i) => {
                  const c = courseBySlug.get(slug);
                  return (
                    <li
                      key={slug}
                      className={
                        'flex items-center gap-2 p-2.5 rounded-[var(--radius-md)] bg-bg-secondary border text-sm ' +
                        (c || courses.length === 0 ? 'border-glass-white-10' : 'border-error/40')
                      }
                    >
                      <span className="w-6 h-6 shrink-0 rounded-full bg-accent/15 text-accent-text text-xs font-bold flex items-center justify-center">
                        {fmt(i + 1)}
                      </span>
                      <span className="flex-1 text-text-primary truncate">
                        {titleOf(slug)}
                        {!c && courses.length > 0 && <span className="text-error text-xs"> (دورة غير موجودة)</span>}
                      </span>
                      {c && (
                        <span className="hidden sm:inline text-text-muted text-xs shrink-0">
                          {c.price > 0 ? `${fmt(c.price)} ج.م` : 'مجانية'}
                          {c.duration ? ` · ${c.duration}` : ''}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => moveCourse(i, -1)}
                        disabled={i === 0}
                        className="w-8 h-8 flex items-center justify-center rounded-md text-text-muted hover:text-text-primary disabled:opacity-30"
                        aria-label="تحريك لأعلى"
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCourse(i, 1)}
                        disabled={i === form.courseSlugs.length - 1}
                        className="w-8 h-8 flex items-center justify-center rounded-md text-text-muted hover:text-text-primary disabled:opacity-30"
                        aria-label="تحريك لأسفل"
                      >
                        <ChevronDown size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCourse(slug)}
                        className="w-8 h-8 flex items-center justify-center rounded-md text-error hover:bg-error/10"
                        aria-label="إزالة"
                      >
                        <X size={15} />
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="relative mb-2">
              <Search size={15} className="absolute top-1/2 -translate-y-1/2 start-3 text-text-muted pointer-events-none" />
              <input
                type="search"
                value={courseQuery}
                onChange={(e) => setCourseQuery(e.target.value)}
                placeholder="ابحث في الدورات لإضافتها..."
                className={inputCls + ' ps-9'}
              />
            </div>
            <div className="max-h-48 overflow-y-auto thin-scrollbar rounded-[var(--radius-md)] border border-glass-white-10 divide-y divide-glass-white-10">
              {courses.length === 0 ? (
                <p className="p-3 text-text-muted text-sm">لا توجد دورات متاحة للإضافة.</p>
              ) : filteredCourses.length === 0 ? (
                <p className="p-3 text-text-muted text-sm">لا توجد دورة تطابق البحث.</p>
              ) : (
                filteredCourses.map((c) => (
                  <label
                    key={c.slug}
                    className="flex items-center gap-2 p-2.5 text-sm text-text-secondary cursor-pointer hover:bg-glass-white-8"
                  >
                    <input
                      type="checkbox"
                      checked={form.courseSlugs.includes(c.slug)}
                      onChange={() => toggleCourse(c.slug)}
                    />
                    <span className="flex-1">{c.title}</span>
                    <span className="text-text-muted text-xs">{c.price > 0 ? `${fmt(c.price)} ج.م` : 'مجانية'}</span>
                  </label>
                ))
              )}
            </div>
            <p className="text-text-muted text-xs mt-1">الدورات المضافة تظهر بنفس الترتيب أعلاه داخل صفحة المسار.</p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 mb-4">
            <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              />
              منشور (يظهر للزوار في صفحة المسارات)
            </label>
            <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured ?? false}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              مسار مميّز (يظهر أولًا بشارة «مميّز»)
            </label>
          </div>

          <div className="mb-4 p-4 rounded-[var(--radius-md)] border border-glass-white-10">
            <h3 className="text-sm font-semibold text-text-primary mb-1">معاينة البطاقة</h3>
            <p className="text-text-muted text-xs mb-3">هكذا ستظهر في صفحة المسارات، وتتحدّث مباشرة أثناء الكتابة.</p>
            <div className="max-w-[360px] mx-auto">
              <TrackCard track={previewTrack} preview />
            </div>
          </div>

          {formWarnings.length > 0 && (
            <ul className="mb-4 p-3 rounded-[var(--radius-md)] bg-warning/10 border border-warning/30 space-y-1 text-xs text-text-secondary">
              {formWarnings.map((w) => (
                <li key={w} className="flex items-start gap-2">
                  <AlertTriangle size={14} className="text-warning shrink-0 mt-0.5" />
                  {w}
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={saving}
              icon={saving ? <Loader2 size={16} className="animate-spin" /> : undefined}
            >
              {saving ? 'جاري الحفظ...' : 'حفظ'}
            </Button>
            <Button variant="outline" onClick={() => cancel()}>
              إلغاء
            </Button>
          </div>
        </div>
      )}

      {/* ── شريط البحث والتصفية ── */}
      {!loading && tracks.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute top-1/2 -translate-y-1/2 start-3 text-text-muted pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالعنوان أو الرابط أو المستوى..."
              className={inputCls + ' ps-9'}
            />
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatus(tab.id)}
                className={
                  'px-3 py-2 rounded-[var(--radius-md)] text-xs font-semibold border transition-colors ' +
                  (status === tab.id
                    ? 'bg-accent/15 text-accent-text border-accent/40'
                    : 'text-text-secondary border-glass-white-10 hover:text-text-primary')
                }
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── شريط الإجراءات الجماعية ── */}
      {selected.size > 0 && (
        <div className="mb-4 p-3 rounded-[var(--radius-md)] bg-accent/10 border border-accent/30 flex items-center gap-2 flex-wrap text-sm">
          <span className="font-semibold text-text-primary">تم تحديد {fmt(selected.size)}</span>
          <Button size="sm" variant="outline" onClick={() => handleBulkPublish(true)} icon={<Eye size={14} />}>
            نشر
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleBulkPublish(false)} icon={<EyeOff size={14} />}>
            إخفاء
          </Button>
          <Button size="sm" variant="outline" onClick={handleBulkDelete} icon={<Trash2 size={14} />}>
            حذف
          </Button>
          <button onClick={() => setSelected(new Set())} className="text-text-muted hover:text-text-primary text-xs ms-auto">
            إلغاء التحديد
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-accent" size={28} />
        </div>
      ) : tracks.length === 0 ? (
        <p className="text-text-muted text-sm">لا توجد مسارات حاليًا. اضغط «إضافة مسار جديد» للبدء.</p>
      ) : visible.length === 0 ? (
        <p className="text-text-muted text-sm">لا توجد مسارات تطابق البحث أو التصفية الحالية.</p>
      ) : (
        <div className="grid gap-4">
          <label className="flex items-center gap-2 text-xs text-text-muted cursor-pointer w-fit">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} />
            تحديد الكل ({fmt(visible.length)})
          </label>

          {visible.map((t) => {
            const index = tracks.findIndex((x) => x._id === t._id);
            const missingCourses = courses.length > 0 ? t.courseSlugs.filter((s) => !courseBySlug.has(s)).length : 0;
            const discountExpired =
              t.discountPercent > 0 && t.price > 0 && !t.discountActive;
            const busy = busyId === t._id;
            const warnings: string[] = [];
            if (missingCourses > 0) warnings.push(`${fmt(missingCourses)} دورة محذوفة (ستُتجاهل في صفحة المسار)`);
            const found = t.courseSlugs.map((s) => courseBySlug.get(s)).filter((c): c is CourseOption => !!c);
            const lessons = found.reduce((n, c) => n + c.lessons, 0);
            const minutes = found.reduce((n, c) => n + c.minutes, 0);
            const ready = readiness(t);
            const readyColor = ready.percent >= 100 ? 'bg-success' : ready.percent >= 60 ? 'bg-accent' : 'bg-warning';

            return (
              <div
                key={t._id}
                className={
                  'bg-[var(--color-bg-secondary)] border backdrop-blur-xl rounded-[var(--radius-lg)] p-5 flex items-start justify-between gap-4 flex-wrap ' +
                  (selected.has(t._id) ? 'border-accent/50' : 'border-glass-white-10') +
                  (busy ? ' opacity-60 pointer-events-none' : '')
                }
              >
                <div className="flex items-start gap-3 flex-1 min-w-[260px]">
                  <input
                    type="checkbox"
                    className="mt-1.5"
                    checked={selected.has(t._id)}
                    onChange={() => toggleSelect(t._id)}
                    aria-label={`تحديد ${t.title}`}
                  />
                  <div className="hidden sm:flex relative w-32 h-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-glass-white-10 bg-glass-white-6 text-text-muted">
                    {t.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon size={22} aria-label="بلا صورة" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-semibold text-text-primary">{t.title}</h3>
                      {t.isFeatured && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-warning/15 text-warning">
                          مميّز
                        </span>
                      )}
                      <span
                        className={
                          'text-[10px] font-semibold px-1.5 py-0.5 rounded ' +
                          (t.isPublished ? 'bg-success/15 text-success' : 'bg-glass-white-10 text-text-muted')
                        }
                      >
                        {t.isPublished ? 'منشور' : 'مسودة'}
                      </span>
                      {discountExpired && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-glass-white-10 text-text-muted">
                          الخصم منتهٍ
                        </span>
                      )}
                    </div>
                    {t.description && <p className="text-text-secondary text-sm mb-1.5 line-clamp-2">{t.description}</p>}

                    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted mb-1.5">
                      <li className="inline-flex items-center gap-1">
                        <Layers size={12} /> {fmt(t.coursesCount)} دورات
                      </li>
                      {lessons > 0 && (
                        <li className="inline-flex items-center gap-1">
                          <PlayCircle size={12} /> {fmt(lessons)} درسًا
                        </li>
                      )}
                      {minutes > 0 && (
                        <li className="inline-flex items-center gap-1">
                          <Clock size={12} /> {formatMinutes(minutes)}
                        </li>
                      )}
                      {t.level && <li>{t.level}</li>}
                      {t.price > 0 && (
                        <li className="font-semibold text-text-secondary">
                          {t.discountActive
                            ? `${fmt(t.finalPrice)} ج.م بدل ${fmt(t.price)} (خصم ${fmt(t.discountPercent)}%)`
                            : `${fmt(t.price)} ج.م`}
                        </li>
                      )}
                    </ul>

                    {found.length > 0 && (
                      <ol className="flex flex-wrap items-center gap-1.5 mb-2">
                        {found.slice(0, 3).map((c, i) => (
                          <li
                            key={c.slug}
                            className="inline-flex max-w-[190px] items-center gap-1.5 rounded-full border border-glass-white-10 py-0.5 pe-2.5 ps-0.5 text-[11px] text-text-secondary"
                          >
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent/15 text-[10px] font-bold text-accent-text">
                              {fmt(i + 1)}
                            </span>
                            <span className="truncate">{c.title}</span>
                          </li>
                        ))}
                        {found.length > 3 && <li className="text-[11px] text-text-muted">+{fmt(found.length - 3)} أخرى</li>}
                      </ol>
                    )}

                    <div className="flex items-center gap-2 mb-1" title={ready.missing.length ? `ينقصه: ${ready.missing.join('، ')}` : 'البيانات مكتملة'}>
                      <RouteIcon size={12} className="shrink-0 text-text-muted" />
                      <div
                        className="h-1.5 w-24 overflow-hidden rounded-full bg-glass-white-10"
                        role="progressbar"
                        aria-label="اكتمال بيانات المسار"
                        aria-valuenow={ready.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div className={'h-full rounded-full ' + readyColor} style={{ width: `${ready.percent}%` }} />
                      </div>
                      <span className="text-[11px] text-text-muted">
                        {ready.missing.length === 0 ? 'البيانات مكتملة' : `اكتمال ${fmt(ready.percent)}% · ينقصه: ${ready.missing.join('، ')}`}
                      </span>
                    </div>
                    <p className="text-text-muted text-[11px]" dir="ltr" style={{ textAlign: 'right' }}>
                      /tracks/{t.slug}
                    </p>
                    {warnings.length > 0 && (
                      <p className="text-warning text-xs mt-1 flex items-center gap-1">
                        <AlertTriangle size={12} />
                        {warnings.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    onClick={() => handleMove(t._id, 'up')}
                    disabled={index === 0 || filtersActive}
                    className={iconBtn}
                    aria-label="تحريك لأعلى"
                    title={filtersActive ? 'أزل البحث/التصفية لإعادة الترتيب' : 'تحريك لأعلى'}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    onClick={() => handleMove(t._id, 'down')}
                    disabled={index === tracks.length - 1 || filtersActive}
                    className={iconBtn}
                    aria-label="تحريك لأسفل"
                    title={filtersActive ? 'أزل البحث/التصفية لإعادة الترتيب' : 'تحريك لأسفل'}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    onClick={() => handleToggleFeatured(t)}
                    className={iconBtn + (t.isFeatured ? ' !text-warning' : ' hover:!text-warning')}
                    aria-label={t.isFeatured ? 'إلغاء التمييز' : 'تمييز المسار'}
                    title={t.isFeatured ? 'إلغاء التمييز' : 'تمييز المسار'}
                  >
                    <Star size={15} fill={t.isFeatured ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    onClick={() => handleTogglePublish(t)}
                    className={iconBtn + ' hover:!text-accent'}
                    aria-label={t.isPublished ? 'إخفاء' : 'نشر'}
                    title={t.isPublished ? 'إخفاء المسار' : 'نشر المسار'}
                  >
                    {t.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                  <a
                    href={`/tracks/${encodeURIComponent(t.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={iconBtn}
                    aria-label="فتح صفحة المسار"
                    title={t.isPublished ? 'فتح صفحة المسار' : 'المسودة لا تظهر للزوار'}
                  >
                    <ExternalLink size={15} />
                  </a>
                  <button onClick={() => handleCopyLink(t)} className={iconBtn} aria-label="نسخ الرابط" title="نسخ الرابط">
                    <Link2 size={15} />
                  </button>
                  <button onClick={() => handleDuplicate(t)} className={iconBtn} aria-label="نسخ المسار" title="إنشاء نسخة كمسودة">
                    <Copy size={15} />
                  </button>
                  <Button variant="outline" size="sm" onClick={() => startEdit(t)} icon={<Pencil size={14} />}>
                    تعديل
                  </Button>
                  <button
                    onClick={() => handleDelete(t)}
                    className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-md)] text-error hover:bg-error/10"
                    aria-label="حذف"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
