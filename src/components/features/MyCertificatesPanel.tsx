// ============================================================
// MyCertificatesPanel — "شهاداتي": شهادات الإتمام اللي حصل عليها الطالب
// ============================================================

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Award, Check, Copy, Search, ShieldCheck, ExternalLink } from 'lucide-react';
import { ImageWithFallback, Skeleton } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { getMyCoursesOverview, type MyCourseRow } from '@/actions/my-courses';

export function MyCertificatesPanel() {
  const [rows, setRows] = useState<MyCourseRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getMyCoursesOverview()
      .then((r) => alive && setRows(r))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, []);

  const certs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? [])
      .filter((r) => r.status === 'done')
      .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
      .filter((r) => !q || r.title.toLowerCase().includes(q));
  }, [rows, query]);

  const total = (rows ?? []).filter((r) => r.status === 'done').length;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // بعض المتصفحات بتمنع الوصول للحافظة
    }
  };

  return (
    <section className="min-w-0 space-y-6">
      <header>
        <h1 className="text-2xl font-black text-text-primary md:text-3xl">شهاداتي</h1>
        <p className="mt-1 text-sm text-text-secondary">
          كل شهاداتك الموثّقة: اعرضها وحمّلها، وشارك رقم التحقق مع أي جهة.
        </p>
      </header>

      {rows === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64 rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : total === 0 ? (
        <div className="panel flex flex-col items-center gap-3 py-14 text-center">
          <Award size={30} className="text-text-muted" />
          <p className="text-text-secondary">لا توجد شهادات بعد — أكمل مشاهدة كل دروس دورة للحصول على شهادتك</p>
          <Link
            href="/dashboard/courses"
            className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-gradient-to-br from-accent-600 to-accent-700 px-5 text-sm font-bold text-white"
          >
            انتقل إلى دوراتي
          </Link>
        </div>
      ) : (
        <>
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary">
              <Award size={16} className="text-accent" /> {total} شهادة
            </span>
            <label className="relative block w-full sm:w-64">
              <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم الدورة…"
                aria-label="ابحث باسم الدورة"
                className="h-10 w-full rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] pr-9 pl-3 text-base text-text-primary outline-none focus:border-accent sm:text-sm"
              />
            </label>
          </div>

          {certs.length === 0 ? (
            <p className="panel text-center text-sm text-text-secondary">لا توجد شهادات مطابقة</p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {certs.map((c) => (
                <li key={c.courseId} className="surface-card flex min-w-0 flex-col overflow-hidden !rounded-[var(--radius-lg)]">
                  <div className="relative aspect-video">
                    <ImageWithFallback src={c.thumbnail} alt="" fill className="object-cover" sizes="(max-width: 640px) 100vw, 320px" />
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-br from-accent-500 to-accent-600 px-3 py-1 text-xs font-bold text-white">
                      <Award size={13} /> شهادة دورة
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
                    <h3 className="text-base font-extrabold leading-snug text-text-primary [overflow-wrap:anywhere]">{c.title}</h3>
                    {c.completedAt && (
                      <p className="text-xs text-text-muted">صدرت في {formatDate(new Date(c.completedAt))}</p>
                    )}
                    {c.certificateCode && (
                      <p
                        dir="ltr"
                        className="flex min-w-0 items-center gap-2 rounded-[var(--radius-md)] bg-glass-white-6 px-3 py-2 text-xs text-text-secondary"
                      >
                        <ShieldCheck size={14} className="shrink-0 text-success" />
                        <span className="min-w-0 flex-1 truncate font-mono">{c.certificateCode}</span>
                        <button
                          type="button"
                          onClick={() => copyCode(c.certificateCode!)}
                          title="نسخ رقم التحقق"
                          aria-label="نسخ رقم التحقق"
                          className="shrink-0 text-text-muted hover:text-accent"
                        >
                          {copied === c.certificateCode ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </p>
                    )}
                    <div className="mt-auto flex items-center gap-2">
                      <Link
                        href={`/courses/${c.slug}/certificate`}
                        className="inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-600 to-accent-700 text-sm font-bold text-white"
                      >
                        عرض وتحميل الشهادة
                      </Link>
                      <Link
                        href="/verify-certificate"
                        target="_blank"
                        title="صفحة التحقق من الشهادة"
                        aria-label="صفحة التحقق من الشهادة"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-md)] border border-glass-white-10 text-text-secondary hover:bg-[var(--accent-soft)] hover:text-accent"
                      >
                        <ExternalLink size={16} />
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
