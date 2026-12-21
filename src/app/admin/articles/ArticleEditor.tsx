'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, Bold, Check, ExternalLink, Heading2, Heading3, ImagePlus, Italic, Lightbulb, Link2,
  List, ListOrdered, Loader2, Minus, Quote, RotateCcw, Save, Send, Trash2, UploadCloud, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui';
import { ArticleBody } from '@/components/articles/ArticleBody';
import { countWords, estimateReadingMinutes, slugify } from '@/lib/article-utils';
import { getAdminArticle, saveArticle, type ArticleInput } from '@/actions/articles';

const EMPTY: ArticleInput = {
  title: '', slug: '', excerpt: '', content: '', coverImage: '', category: '', tags: [],
  author: 'أبو سفيان', authorImage: '', status: 'draft', isFeatured: false, publishedAt: null, metaDescription: '',
};

const field = 'w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm outline-none focus:border-accent transition-colors';
const label = 'block text-sm font-medium text-text-secondary mb-1.5';

async function uploadImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/upload', { method: 'POST', body: fd });
  const json = await res.json();
  if (!res.ok || !json.url) throw new Error(json.error || 'فشل رفع الصورة');
  return json.url as string;
}

export function ArticleEditor({
  articleId,
  categories,
  onClose,
}: {
  articleId: string | null;
  categories: string[];
  onClose: (refresh: boolean) => void;
}) {
  const draftKey = `article-draft:${articleId ?? 'new'}`;
  const [id, setId] = useState<string | null>(articleId);
  const [form, setForm] = useState<ArticleInput>(EMPTY);
  const [baseline, setBaseline] = useState<string>(JSON.stringify(EMPTY));
  const [loading, setLoading] = useState(!!articleId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [slugTouched, setSlugTouched] = useState(!!articleId);
  const [tagInput, setTagInput] = useState('');
  const [uploading, setUploading] = useState<'cover' | 'inline' | 'author' | null>(null);
  const [recover, setRecover] = useState<ArticleInput | null>(null);

  const area = useRef<HTMLTextAreaElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);
  const inlineInput = useRef<HTMLInputElement>(null);
  const authorInput = useRef<HTMLInputElement>(null);

  const dirty = JSON.stringify(form) !== baseline;
  const words = useMemo(() => countWords(form.content), [form.content]);
  const minutes = useMemo(() => estimateReadingMinutes(form.content), [form.content]);

  const set = <K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // ── تحميل المقال + استرجاع المسودة المحلية ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let initial = EMPTY;
      if (articleId) {
        const a = await getAdminArticle(articleId);
        if (cancelled) return;
        if (!a) { setError('تعذّر تحميل المقال'); setLoading(false); return; }
        initial = {
          title: a.title, slug: a.slug, excerpt: a.excerpt, content: a.content, coverImage: a.coverImage,
          category: a.category, tags: a.tags, author: a.author, authorImage: a.authorImage, status: a.status, isFeatured: a.isFeatured,
          publishedAt: a.publishedAt ? a.publishedAt.slice(0, 10) : null, metaDescription: a.metaDescription,
        };
      }
      setForm(initial);
      setBaseline(JSON.stringify(initial));
      setLoading(false);
      try {
        const raw = localStorage.getItem(draftKey);
        if (raw && raw !== JSON.stringify(initial)) {
          const parsed = JSON.parse(raw) as ArticleInput;
          if (parsed.title || parsed.content) setRecover(parsed);
        }
      } catch { /* تجاهل */ }
    })();
    return () => { cancelled = true; };
  }, [articleId, draftKey]);

  // ── حفظ تلقائي محلي (احتياطي ضد إغلاق المتصفح) ──
  useEffect(() => {
    if (loading || !dirty) return;
    const t = setTimeout(() => {
      try { localStorage.setItem(draftKey, JSON.stringify(form)); } catch { /* تجاهل */ }
    }, 1500);
    return () => clearTimeout(t);
  }, [form, dirty, loading, draftKey]);

  // ── تحذير قبل المغادرة ──
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const persist = useCallback(
    async (override?: Partial<ArticleInput>) => {
      const data = { ...form, ...override };
      if (!data.title.trim()) { setError('عنوان المقال مطلوب'); return; }
      setSaving(true);
      setError('');
      const res = await saveArticle(id, data);
      setSaving(false);
      if (!res.success) { setError(res.error || 'حدث خطأ أثناء الحفظ'); return; }
      const next = { ...data, slug: res.slug ?? data.slug };
      setForm(next);
      setBaseline(JSON.stringify(next));
      setId(res.id ?? id);
      setSlugTouched(true);
      setSavedAt(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }));
      try { localStorage.removeItem(draftKey); } catch { /* تجاهل */ }
    },
    [form, id, draftKey]
  );

  // Ctrl/Cmd + S
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!saving && !uploading) persist();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [persist, saving, uploading]);

  const close = () => {
    if (dirty && !confirm('عندك تعديلات غير محفوظة. تخرج بدون حفظ؟')) return;
    onClose(!!savedAt);
  };

  // ── أدوات التحرير ──
  const edit = (fn: (value: string, start: number, end: number) => { text: string; start: number; end: number }) => {
    const el = area.current;
    if (!el) return;
    const { text, start, end } = fn(el.value, el.selectionStart, el.selectionEnd);
    set('content', text);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start, end); });
  };

  const wrap = (before: string, after: string, placeholder: string) =>
    edit((v, s, e) => {
      const sel = v.slice(s, e) || placeholder;
      return { text: v.slice(0, s) + before + sel + after + v.slice(e), start: s + before.length, end: s + before.length + sel.length };
    });

  const prefixLines = (prefix: string | ((i: number) => string), placeholder: string) =>
    edit((v, s, e) => {
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const leIdx = v.indexOf('\n', e);
      const le = leIdx === -1 ? v.length : leIdx;
      const block = v.slice(ls, le) || placeholder;
      const out = block.split('\n').map((l, i) => (typeof prefix === 'function' ? prefix(i) : prefix) + l).join('\n');
      return { text: v.slice(0, ls) + out + v.slice(le), start: ls, end: ls + out.length };
    });

  const insertBlock = (block: string) =>
    edit((v, s, e) => {
      const text = v.slice(0, s) + (s > 0 && !v.slice(0, s).endsWith('\n\n') ? '\n\n' : '') + block + '\n\n' + v.slice(e);
      const pos = text.length - (v.length - e);
      return { text, start: pos, end: pos };
    });

  const addLink = () => {
    const url = prompt('رابط الوجهة (https://...)');
    if (!url) return;
    wrap('[', `](${url.trim()})`, 'نص الرابط');
  };

  const onInlineImage = async (file?: File) => {
    if (!file) return;
    setUploading('inline'); setError('');
    try {
      const url = await uploadImage(file);
      insertBlock(`![وصف الصورة](${url})`);
    } catch (e) { setError(e instanceof Error ? e.message : 'فشل رفع الصورة'); }
    setUploading(null);
    if (inlineInput.current) inlineInput.current.value = '';
  };

  const onCover = async (file?: File) => {
    if (!file) return;
    setUploading('cover'); setError('');
    try { set('coverImage', await uploadImage(file)); }
    catch (e) { setError(e instanceof Error ? e.message : 'فشل رفع الصورة'); }
    setUploading(null);
    if (coverInput.current) coverInput.current.value = '';
  };

  const onAuthorImage = async (file?: File) => {
    if (!file) return;
    setUploading('author'); setError('');
    try { set('authorImage', await uploadImage(file)); }
    catch (e) { setError(e instanceof Error ? e.message : 'فشل رفع الصورة'); }
    setUploading(null);
    if (authorInput.current) authorInput.current.value = '';
  };

  const addTags = (raw: string) => {
    const parts = raw.split(/[,،\n]/).map((t) => t.trim()).filter(Boolean);
    if (!parts.length) return;
    set('tags', Array.from(new Set([...form.tags, ...parts])).slice(0, 12));
    setTagInput('');
  };

  const toolbar: { icon: typeof Bold; title: string; run: () => void }[] = [
    { icon: Heading2, title: 'عنوان رئيسي', run: () => prefixLines('## ', 'عنوان القسم') },
    { icon: Heading3, title: 'عنوان فرعي', run: () => prefixLines('### ', 'عنوان فرعي') },
    { icon: Bold, title: 'غامق', run: () => wrap('**', '**', 'نص غامق') },
    { icon: Italic, title: 'مائل', run: () => wrap('*', '*', 'نص مائل') },
    { icon: Link2, title: 'رابط', run: addLink },
    { icon: List, title: 'قائمة نقطية', run: () => prefixLines('- ', 'عنصر') },
    { icon: ListOrdered, title: 'قائمة مرقمة', run: () => prefixLines((i) => `${i + 1}. `, 'عنصر') },
    { icon: Quote, title: 'اقتباس', run: () => prefixLines('> ', 'اقتباس مميز') },
    { icon: Lightbulb, title: 'نصيحة مميزة', run: () => prefixLines('!> ', 'نصيحة للقارئ') },
    { icon: Minus, title: 'فاصل', run: () => insertBlock('---') },
  ];

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-9 w-56 rounded-md bg-glass-white-8" />
        <div className="h-96 w-full rounded-lg bg-glass-white-8" />
      </div>
    );
  }

  const isPublished = form.status === 'published';

  return (
    <div className="pb-24">
      {/* ── رأس المحرر ── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button onClick={close} className="flex items-center gap-2 text-sm font-bold text-text-secondary transition-colors hover:text-accent">
          <ArrowRight size={18} />
          كل المقالات
        </button>
        <div className="flex items-center gap-3 text-xs text-text-muted">
          {dirty ? (
            <span className="flex items-center gap-1.5 text-warning"><span className="h-2 w-2 rounded-full bg-warning" />تعديلات غير محفوظة</span>
          ) : savedAt ? (
            <span className="flex items-center gap-1.5 text-success"><Check size={14} />تم الحفظ {savedAt}</span>
          ) : null}
          {id && isPublished && form.slug && (
            <a href={`/articles/${form.slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-bold text-accent hover:underline">
              <ExternalLink size={14} />عرض المقال
            </a>
          )}
        </div>
      </div>

      {recover && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--accent-line)] bg-[var(--accent-soft)] p-4 text-sm">
          <span className="text-text-primary">وجدنا نسخة غير محفوظة من آخر مرة كنت تكتب فيها.</span>
          <span className="flex gap-2">
            <Button size="sm" icon={<RotateCcw size={14} />} onClick={() => { setForm({ ...EMPTY, ...recover }); setSlugTouched(true); setRecover(null); }}>استعادة</Button>
            <Button size="sm" variant="ghost" onClick={() => { try { localStorage.removeItem(draftKey); } catch { /* */ } setRecover(null); }}>تجاهل</Button>
          </span>
        </div>
      )}

      {error && <div className="mb-5 rounded-[var(--radius-md)] bg-error/10 p-3 text-sm text-error">{error}</div>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        {/* ── العمود الرئيسي ── */}
        <div className="space-y-5">
          <div className="panel !p-5 space-y-4">
            <div>
              <label className={label}>عنوان المقال</label>
              <input
                value={form.title}
                onChange={(e) => {
                  set('title', e.target.value);
                  if (!slugTouched) set('slug', slugify(e.target.value));
                }}
                placeholder="عنوان جذاب يوضّح فائدة المقال"
                className={cn(field, 'text-lg font-bold')}
                maxLength={200}
              />
            </div>
            <div>
              <label className={label}>الرابط المختصر</label>
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-glass-white-10 bg-bg-secondary px-3 focus-within:border-accent" dir="ltr">
                <span className="shrink-0 text-xs text-text-muted">/articles/</span>
                <input
                  value={form.slug}
                  onChange={(e) => { setSlugTouched(true); set('slug', e.target.value); }}
                  onBlur={() => set('slug', slugify(form.slug))}
                  className="w-full bg-transparent py-3 text-sm text-text-primary outline-none"
                  placeholder="article-slug"
                />
              </div>
            </div>
            <div>
              <label className={label}>الملخص <span className="text-text-muted">({form.excerpt.length}/400)</span></label>
              <textarea
                value={form.excerpt}
                onChange={(e) => set('excerpt', e.target.value)}
                rows={3}
                maxLength={400}
                placeholder="سطرين يظهران في البطاقة وعند المشاركة"
                className={cn(field, 'resize-y')}
              />
            </div>
          </div>

          {/* ── محرر المحتوى ── */}
          <div className="panel !p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-glass-white-10 px-3 py-2">
              <div className="flex rounded-full bg-glass-white-6 p-1 text-sm font-bold">
                {(['write', 'preview'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={cn('rounded-full px-4 py-1.5 transition-all', tab === t ? 'bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-sm' : 'text-text-secondary hover:text-text-primary')}
                  >
                    {t === 'write' ? 'كتابة' : 'معاينة'}
                  </button>
                ))}
              </div>
              <span className="text-xs text-text-muted">{words.toLocaleString('ar-EG')} كلمة · {minutes} د قراءة</span>
            </div>

            {tab === 'write' ? (
              <>
                <div className="flex flex-wrap items-center gap-1 border-b border-glass-white-8 px-3 py-2">
                  {toolbar.map(({ icon: Icon, title, run }) => (
                    <button key={title} type="button" title={title} aria-label={title} onClick={run}
                      className="rounded-lg p-2 text-text-secondary transition-colors hover:bg-[var(--accent-soft)] hover:text-accent">
                      <Icon size={17} />
                    </button>
                  ))}
                  <button type="button" title="إدراج صورة" aria-label="إدراج صورة" disabled={uploading === 'inline'}
                    onClick={() => inlineInput.current?.click()}
                    className="rounded-lg p-2 text-text-secondary transition-colors hover:bg-[var(--accent-soft)] hover:text-accent disabled:opacity-50">
                    {uploading === 'inline' ? <Loader2 size={17} className="animate-spin" /> : <ImagePlus size={17} />}
                  </button>
                  <input ref={inlineInput} type="file" accept="image/*" hidden onChange={(e) => onInlineImage(e.target.files?.[0])} />
                </div>
                <textarea
                  ref={area}
                  value={form.content}
                  onChange={(e) => set('content', e.target.value)}
                  onPaste={(e) => {
                    const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
                    if (file) { e.preventDefault(); onInlineImage(file); }
                  }}
                  placeholder={'اكتب مقالك هنا...\n\n## عنوان قسم\nفقرة عادية مع **كلمة غامقة**.\n\n- نقطة أولى\n- نقطة ثانية\n\n!> نصيحة مميزة للقارئ'}
                  className="min-h-[28rem] w-full resize-y bg-transparent p-5 text-[0.95rem] leading-8 text-text-primary outline-none"
                />
                <p className="border-t border-glass-white-8 px-4 py-2 text-xs text-text-muted">
                  يمكنك لصق صورة مباشرة داخل المحرر. اختصار الحفظ: Ctrl + S
                </p>
              </>
            ) : (
              <div className="min-h-[28rem] p-5 md:p-8">
                {form.content.trim() ? <ArticleBody content={form.content} /> : <p className="text-text-muted">لا يوجد محتوى بعد.</p>}
              </div>
            )}
          </div>
        </div>

        {/* ── العمود الجانبي ── */}
        <aside className="space-y-5 xl:sticky xl:top-20">
          <div className="panel !p-5 space-y-4">
            <p className="text-sm font-extrabold text-text-primary">النشر</p>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-glass-white-6 p-1 text-sm font-bold">
              {(['draft', 'published'] as const).map((s) => (
                <button key={s} onClick={() => { set('status', s); if (s === 'draft') set('isFeatured', false); }}
                  className={cn('rounded-full py-2 transition-all', form.status === s ? (s === 'published' ? 'bg-success text-white' : 'bg-bg-default text-text-primary shadow-sm') : 'text-text-secondary')}>
                  {s === 'draft' ? 'مسودة' : 'منشور'}
                </button>
              ))}
            </div>
            <label className={cn('flex items-start gap-3 rounded-[var(--radius-md)] border border-glass-white-10 p-3', isPublished ? 'cursor-pointer' : 'opacity-50')}>
              <input type="checkbox" className="mt-1 accent-[var(--color-orange-500)]" disabled={!isPublished}
                checked={form.isFeatured} onChange={(e) => set('isFeatured', e.target.checked)} />
              <span className="text-sm">
                <span className="block font-bold text-text-primary">مقال مميز</span>
                <span className="text-xs text-text-muted">يظهر كبيرًا أعلى صفحة المقالات (واحد فقط في كل مرة)</span>
              </span>
            </label>
            <div>
              <label className={label}>تاريخ النشر (اختياري)</label>
              <input type="date" value={form.publishedAt ?? ''} onChange={(e) => set('publishedAt', e.target.value || null)} className={field} />
              <p className="mt-1.5 text-xs text-text-muted">اختر تاريخًا قادمًا لجدولة ظهور المقال تلقائيًا.</p>
            </div>
          </div>

          <div className="panel !p-5 space-y-3">
            <p className="text-sm font-extrabold text-text-primary">صورة الغلاف</p>
            {form.coverImage ? (
              <div className="group relative overflow-hidden rounded-[var(--radius-md)] border border-glass-white-10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.coverImage} alt="الغلاف" className="aspect-[16/10] w-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button size="sm" variant="secondary" onClick={() => coverInput.current?.click()}>تغيير</Button>
                  <Button size="sm" variant="danger" icon={<Trash2 size={14} />} onClick={() => set('coverImage', '')}>إزالة</Button>
                </div>
              </div>
            ) : (
              <button onClick={() => coverInput.current?.click()} disabled={uploading === 'cover'}
                className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border-2 border-dashed border-glass-white-15 text-sm text-text-secondary transition-colors hover:border-accent hover:text-accent disabled:opacity-60">
                {uploading === 'cover' ? <Loader2 size={24} className="animate-spin" /> : <UploadCloud size={26} />}
                {uploading === 'cover' ? 'جاري الرفع...' : 'ارفع صورة الغلاف'}
              </button>
            )}
            <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => onCover(e.target.files?.[0])} />
            <input value={form.coverImage} onChange={(e) => set('coverImage', e.target.value)} placeholder="أو الصق رابط الصورة" dir="ltr" className={cn(field, 'text-left')} />
          </div>

          <div className="panel !p-5 space-y-4">
            <div>
              <label className={label}>التصنيف</label>
              <input list="article-categories" value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="مثال: التصنيع" className={field} maxLength={60} />
              <datalist id="article-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <div>
              <label className={label}>الوسوم</label>
              {form.tags.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {form.tags.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-accent-700 dark:text-accent-300">
                      {t}
                      <button onClick={() => set('tags', form.tags.filter((x) => x !== t))} aria-label={`حذف ${t}`}><X size={12} /></button>
                    </span>
                  ))}
                </div>
              )}
              <input value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',' || e.key === '،') { e.preventDefault(); addTags(tagInput); } }}
                onBlur={() => addTags(tagInput)} placeholder="اكتب وسمًا واضغط Enter" className={field} />
            </div>
            <div>
              <label className={label}>الكاتب</label>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => authorInput.current?.click()} disabled={uploading === 'author'}
                  className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-dashed border-glass-white-15 bg-glass-white-6 text-text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
                  title="ارفع صورة الكاتب" aria-label="ارفع صورة الكاتب">
                  {form.authorImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.authorImage} alt="الكاتب" className="h-full w-full object-cover" />
                  ) : uploading === 'author' ? (
                    <Loader2 size={20} className="mx-auto animate-spin" />
                  ) : (
                    <UploadCloud size={20} className="mx-auto" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <input value={form.author} onChange={(e) => set('author', e.target.value)} className={field} maxLength={80} />
                  {form.authorImage && (
                    <button type="button" onClick={() => set('authorImage', '')} className="mt-1.5 flex items-center gap-1 text-xs text-text-muted hover:text-error">
                      <Trash2 size={12} />إزالة الصورة
                    </button>
                  )}
                </div>
              </div>
              <input ref={authorInput} type="file" accept="image/*" hidden onChange={(e) => onAuthorImage(e.target.files?.[0])} />
            </div>
            <div>
              <label className={label}>وصف محركات البحث (اختياري)</label>
              <textarea value={form.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} rows={3} maxLength={300}
                placeholder="لو تُرك فارغًا سيُستخدم الملخص" className={cn(field, 'resize-y')} />
            </div>
          </div>
        </aside>
      </div>

      {/* ── شريط الحفظ ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-glass-white-10 bg-[var(--color-header-bg)] backdrop-blur-xl lg:right-72">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 py-3 pl-20 pr-4 md:pl-24 md:pr-8">
          <Button variant="ghost" onClick={close}>إلغاء</Button>
          <div className="flex items-center gap-2">
            {!isPublished && (
              <Button variant="secondary" icon={<Send size={16} />} loading={saving} disabled={!!uploading}
                onClick={() => { set('status', 'published'); persist({ status: 'published' }); }}>
                نشر الآن
              </Button>
            )}
            <Button icon={<Save size={16} />} loading={saving} disabled={!!uploading || (!dirty && !!id)} onClick={() => persist()}>
              {isPublished ? 'حفظ التعديلات' : 'حفظ كمسودة'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
