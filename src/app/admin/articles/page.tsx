'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Copy, Eye, EyeOff, ExternalLink, FileEdit, Newspaper, Pencil, Plus, Search, Star, Trash2, CheckCircle2, Clock, CalendarClock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui';
import { formatArticleDate } from '@/lib/article-utils';
import {
  deleteArticle, duplicateArticle, getAdminArticles, setArticleFeatured, setArticleStatus,
  type ArticleListItem,
} from '@/actions/articles';
import { ArticleEditor } from './ArticleEditor';

type Filter = 'all' | 'published' | 'draft';

function isScheduled(a: ArticleListItem) {
  return a.status === 'published' && !!a.publishedAt && new Date(a.publishedAt).getTime() > Date.now();
}

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<ArticleListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{ id: string | null } | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setArticles(await getAdminArticles());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const run = async (id: string, fn: () => Promise<{ success: boolean; error?: string }>, okText: string) => {
    setBusyId(id);
    const res = await fn();
    setBusyId(null);
    if (res.success) { setNotice({ type: 'ok', text: okText }); await load(); }
    else setNotice({ type: 'err', text: res.error || 'حدث خطأ' });
  };

  const categories = useMemo(() => Array.from(new Set(articles.map((a) => a.category))), [articles]);

  const stats = useMemo(() => ({
    total: articles.length,
    published: articles.filter((a) => a.status === 'published').length,
    drafts: articles.filter((a) => a.status === 'draft').length,
    views: articles.reduce((s, a) => s + a.views, 0),
  }), [articles]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (filter !== 'all' && a.status !== filter) return false;
      if (!q) return true;
      return [a.title, a.category, ...a.tags].some((s) => s.toLowerCase().includes(q));
    });
  }, [articles, filter, query]);

  if (editing) {
    return (
      <ArticleEditor
        articleId={editing.id}
        categories={categories}
        onClose={(refresh) => { setEditing(null); if (refresh) load(); }}
      />
    );
  }

  const statCards = [
    { label: 'كل المقالات', value: stats.total, icon: Newspaper, tone: 'accent' },
    { label: 'منشورة', value: stats.published, icon: CheckCircle2, tone: 'success' },
    { label: 'مسودات', value: stats.drafts, icon: FileEdit, tone: 'navy' },
    { label: 'إجمالي المشاهدات', value: stats.views.toLocaleString('ar-EG'), icon: Eye, tone: 'info' },
  ];

  const iconBtn = 'rounded-lg p-2 text-text-secondary transition-colors hover:bg-[var(--accent-soft)] hover:text-accent disabled:opacity-40';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="mb-1 text-2xl font-bold text-text-primary">المقالات</h1>
          <p className="text-sm text-text-secondary">اكتب وانشر وتحكّم في مقالات الموقع، مع مسودات وجدولة وتمييز.</p>
        </div>
        <Button onClick={() => setEditing({ id: null })} icon={<Plus size={16} />}>مقال جديد</Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((c) => (
          <div key={c.label} className={`admin-stat tone-${c.tone}`}>
            <span className="admin-stat-icon"><c.icon size={22} /></span>
            <span className="min-w-0">
              <span className="block text-2xl font-extrabold leading-none tabular-nums text-text-primary">
                {loading ? <span className="inline-block h-6 w-12 animate-pulse rounded-md bg-glass-white-8" /> : c.value}
              </span>
              <span className="mt-2 block text-sm text-text-muted">{c.label}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-full bg-glass-white-6 p-1 text-sm font-bold">
          {([['all', 'الكل'], ['published', 'منشور'], ['draft', 'مسودة']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={cn('rounded-full px-4 py-1.5 transition-all', filter === k ? 'bg-gradient-to-br from-accent-500 to-accent-600 text-white shadow-sm' : 'text-text-secondary hover:text-text-primary')}>
              {l}
            </button>
          ))}
        </div>
        <label className="relative min-w-[14rem] flex-1">
          <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالعنوان أو التصنيف أو الوسم"
            className="w-full rounded-full border border-glass-white-10 bg-bg-secondary py-2.5 pl-4 pr-10 text-sm text-text-primary outline-none focus:border-accent" />
        </label>
      </div>

      {notice && (
        <div role="status" className={cn('rounded-[var(--radius-md)] p-3 text-sm', notice.type === 'ok' ? 'bg-success/10 text-success' : 'bg-error/10 text-error')}>
          {notice.text}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-glass-white-8" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="panel text-center">
          <div className="icon-tile mb-3 h-14 w-14"><Newspaper size={24} /></div>
          <p className="font-bold text-text-primary">{articles.length === 0 ? 'لم تنشر أي مقال بعد' : 'لا توجد نتائج'}</p>
          <p className="mt-1 text-sm text-text-secondary">
            {articles.length === 0 ? 'ابدأ بكتابة أول مقال، ويمكنك حفظه كمسودة حتى يكتمل.' : 'غيّر الفلتر أو كلمة البحث.'}
          </p>
          {articles.length === 0 && (
            <Button className="mt-5" onClick={() => setEditing({ id: null })} icon={<Plus size={16} />}>اكتب أول مقال</Button>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((a) => {
            const busy = busyId === a._id;
            const scheduled = isScheduled(a);
            return (
              <li key={a._id} className={cn('panel !p-3 md:!p-4 flex flex-col gap-3 sm:flex-row sm:items-center transition-opacity', busy && 'opacity-60')}>
                <button onClick={() => setEditing({ id: a._id })} className="relative h-24 w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-glass-white-8 sm:h-20 sm:w-32" aria-label={`تعديل ${a.title}`}>
                  {a.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.coverImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-text-muted"><Newspaper size={24} /></span>
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    {scheduled ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-info/15 px-2.5 py-0.5 text-xs font-bold text-info"><CalendarClock size={12} />مجدول</span>
                    ) : a.status === 'published' ? (
                      <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-bold text-success">منشور</span>
                    ) : (
                      <span className="rounded-full bg-glass-white-8 px-2.5 py-0.5 text-xs font-bold text-text-secondary">مسودة</span>
                    )}
                    {a.isFeatured && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-accent-700 dark:text-accent-300"><Star size={12} className="fill-current" />مميز</span>}
                    <span className="text-xs text-text-muted">{a.category}</span>
                  </div>
                  <button onClick={() => setEditing({ id: a._id })} className="block max-w-full truncate text-right text-base font-bold text-text-primary hover:text-accent">
                    {a.title}
                  </button>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                    <span className="flex items-center gap-1"><Clock size={12} />{a.readingMinutes} د</span>
                    <span className="flex items-center gap-1"><Eye size={12} />{a.views.toLocaleString('ar-EG')}</span>
                    <span>{a.publishedAt ? formatArticleDate(a.publishedAt) : `آخر تعديل ${formatArticleDate(a.updatedAt)}`}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-0.5 self-end sm:self-center">
                  <button className={iconBtn} disabled={busy} title="تعديل" aria-label="تعديل" onClick={() => setEditing({ id: a._id })}><Pencil size={17} /></button>
                  <button className={iconBtn} disabled={busy} title={a.status === 'published' ? 'إخفاء (تحويل لمسودة)' : 'نشر'} aria-label={a.status === 'published' ? 'إخفاء' : 'نشر'}
                    onClick={() => run(a._id, () => setArticleStatus(a._id, a.status === 'published' ? 'draft' : 'published'), a.status === 'published' ? 'تم تحويل المقال إلى مسودة' : 'تم نشر المقال')}>
                    {a.status === 'published' ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                  <button className={cn(iconBtn, a.isFeatured && 'text-accent')} disabled={busy || a.status !== 'published'} title={a.isFeatured ? 'إلغاء التمييز' : 'تمييز المقال'} aria-label="تمييز"
                    onClick={() => run(a._id, () => setArticleFeatured(a._id, !a.isFeatured), a.isFeatured ? 'تم إلغاء التمييز' : 'تم تمييز المقال')}>
                    <Star size={17} className={a.isFeatured ? 'fill-current' : ''} />
                  </button>
                  <button className={iconBtn} disabled={busy} title="نسخ كمسودة" aria-label="نسخ" onClick={() => run(a._id, () => duplicateArticle(a._id), 'تم إنشاء نسخة كمسودة')}><Copy size={17} /></button>
                  {a.status === 'published' && (
                    <a className={iconBtn} href={`/articles/${a.slug}`} target="_blank" rel="noreferrer" title="عرض في الموقع" aria-label="عرض"><ExternalLink size={17} /></a>
                  )}
                  <button className={cn(iconBtn, 'hover:!bg-[var(--color-error-bg)] hover:!text-error')} disabled={busy} title="حذف" aria-label="حذف"
                    onClick={() => { if (confirm(`حذف المقال "${a.title}" نهائيًا؟`)) run(a._id, () => deleteArticle(a._id), 'تم حذف المقال'); }}>
                    <Trash2 size={17} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
