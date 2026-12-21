'use client';

import { useEffect, useRef, useState, FormEvent } from 'react';
import {
  verifyCertificateByName,
  verifyCertificateByCode,
  type CertificateResult,
} from '@/actions/certificate';
import { formatDate, cn } from '@/lib/utils';
import { buildCertificateCanvas, downloadCertificatePdf } from '@/lib/certificate';
import { FacebookIcon, LinkedinIcon, TwitterIcon } from '@/components/ui/SocialIcons';
import {
  Search,
  Loader2,
  XCircle,
  Hash,
  User,
  Download,
  BadgeCheck,
  CalendarCheck,
  Building2,
  ShieldCheck,
  Copy,
  Check,
  Link2,
  MessageCircle,
} from 'lucide-react';

type Mode = 'code' | 'name';

/** رابط التحقق القابل للمشاركة لشهادة معيّنة */
function buildVerifyUrl(code?: string | null): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return code ? `${origin}/verify-certificate?code=${encodeURIComponent(code)}` : `${origin}/verify-certificate`;
}

/** نتيجة تحقق واحدة: بيانات الشهادة + معاينتها + التحميل والمشاركة (نسخة عربية واحدة) */
function VerifiedCertificate({ r }: { r: CertificateResult }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let alive = true;
    setPreviewUrl(null);
    setPreviewError(false);
    buildCertificateCanvas({
      studentName: r.studentName,
      courseTitle: r.courseTitle,
      completedAt: r.completedAt,
      certificateCode: r.certificateCode,
    })
      .then((canvas) => alive && setPreviewUrl(canvas.toDataURL('image/png')))
      .catch(() => alive && setPreviewError(true));
    return () => {
      alive = false;
    };
  }, [r.studentName, r.courseTitle, r.completedAt, r.certificateCode]);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadCertificatePdf({
        studentName: r.studentName,
        courseTitle: r.courseTitle,
        completedAt: r.completedAt,
        certificateCode: r.certificateCode,
      });
    } finally {
      setDownloading(false);
    }
  };

  const flash = (set: (v: boolean) => void) => {
    set(true);
    setTimeout(() => set(false), 2000);
  };

  const copyKey = async () => {
    if (!r.certificateCode) return;
    try {
      await navigator.clipboard.writeText(r.certificateCode);
      flash(setCopiedKey);
    } catch {
      // بعض المتصفحات تمنع الوصول للحافظة
    }
  };

  const verifyUrl = buildVerifyUrl(r.certificateCode);
  const shareText = `شهادة إتمام دورة: ${r.courseTitle}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      flash(setCopiedLink);
    } catch {
      // تجاهل
    }
  };

  const shareLinks = [
    {
      label: 'مشاركة على LinkedIn',
      href: `https://www.linkedin.com/shareArticle?url=${encodeURIComponent(verifyUrl)}`,
      icon: <LinkedinIcon size={18} />,
    },
    {
      label: 'مشاركة على Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(verifyUrl)}`,
      icon: <FacebookIcon size={18} />,
    },
    {
      label: 'مشاركة على X',
      href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(verifyUrl)}&text=${encodeURIComponent(shareText)}`,
      icon: <TwitterIcon size={18} />,
    },
    {
      label: 'مشاركة على WhatsApp',
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n${verifyUrl}`)}`,
      icon: <MessageCircle size={18} />,
    },
  ];

  const metaRow = 'flex items-center justify-between gap-3 border-t border-glass-white-10 py-3 first:border-t-0';
  const metaLabel = 'inline-flex items-center gap-2 text-sm text-text-muted';

  return (
    <section dir="rtl" className="space-y-6">
      {/* الترويسة: تم التحقق */}
      <header className="flex items-start gap-4 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-success/15 text-success">
          <BadgeCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-success">تم التحقق</p>
          <h2 className="text-lg font-extrabold text-text-primary md:text-xl">شهادة موثّقة من أبو سفيان</h2>
          <p className="mt-1 text-sm text-text-secondary">
            هذه الشهادة صالحة، وصادرة باسم صاحبها المذكور أدناه بعد إتمامه جميع المتطلبات.
          </p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* بيانات الشهادة */}
        <article
          aria-label="بيانات الشهادة"
          className="min-w-0 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-5"
        >
          <div className="mb-4">
            <small className="text-xs text-text-muted">صاحب الشهادة</small>
            <strong className="mt-1 block text-xl font-extrabold text-text-primary [overflow-wrap:anywhere]">
              {r.studentName}
            </strong>
          </div>

          <div className="mb-4 rounded-[var(--radius-md)] bg-glass-white-6 p-3">
            <small className="text-xs text-text-muted">الشهادة</small>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <strong className="min-w-0 text-base font-bold text-text-primary [overflow-wrap:anywhere]">
                {r.courseTitle}
              </strong>
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-accent">دورة</span>
            </div>
          </div>

          <dl>
            <div className={metaRow}>
              <dt className={metaLabel}>
                <CalendarCheck className="h-4 w-4" aria-hidden="true" /> تاريخ الإصدار
              </dt>
              <dd className="text-sm font-semibold text-text-primary">{formatDate(new Date(r.completedAt))}</dd>
            </div>
            <div className={metaRow}>
              <dt className={metaLabel}>
                <Building2 className="h-4 w-4" aria-hidden="true" /> الجهة المانحة
              </dt>
              <dd className="text-sm font-semibold text-text-primary">أبو سفيان</dd>
            </div>
            {r.certificateCode && (
              <div className={metaRow}>
                <dt className={metaLabel}>
                  <Hash className="h-4 w-4" aria-hidden="true" /> مفتاح الشهادة
                </dt>
                <dd className="flex min-w-0 items-center gap-2">
                  <code dir="ltr" className="min-w-0 truncate font-mono text-sm font-semibold text-text-primary">
                    {r.certificateCode}
                  </code>
                  <button
                    type="button"
                    onClick={copyKey}
                    title="نسخ مفتاح الشهادة"
                    aria-label="نسخ مفتاح الشهادة"
                    className="shrink-0 text-text-muted hover:text-accent"
                  >
                    {copiedKey ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </dd>
              </div>
            )}
            <div className={metaRow}>
              <dt className={metaLabel}>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" /> الحالة
              </dt>
              <dd className="text-sm font-bold text-success">صالحة</dd>
            </div>
          </dl>
        </article>

        {/* المعاينة + الإجراءات */}
        <div className="min-w-0 space-y-4">
          <figure
            className="relative w-full overflow-hidden rounded-[var(--radius-md)] bg-white shadow-xl"
            style={{ aspectRatio: '1600 / 1131', colorScheme: 'light' }}
          >
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={`شهادة إتمام دورة ${r.courseTitle} — ${r.studentName}`}
                className="absolute inset-0 h-full w-full select-none"
              />
            ) : previewError ? (
              <div className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-text-muted">
                تعذّر عرض المعاينة، يمكنك تحميل الشهادة مباشرة
              </div>
            ) : (
              <div className="absolute inset-0 grid place-items-center">
                <Loader2 className="h-6 w-6 animate-spin text-text-muted" />
              </div>
            )}
          </figure>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-accent px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-600 disabled:opacity-60"
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {downloading ? 'جاري التجهيز...' : 'تحميل الشهادة'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-4 py-3">
            <span className="text-sm font-semibold text-text-secondary">شارك الشهادة</span>
            <div className="flex items-center gap-2">
              {shareLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="grid h-9 w-9 place-items-center rounded-full border border-glass-white-10 text-text-secondary transition-colors hover:bg-[var(--accent-soft)] hover:text-accent"
                >
                  {s.icon}
                </a>
              ))}
              <button
                type="button"
                onClick={copyLink}
                aria-label="نسخ رابط التحقق"
                title="نسخ رابط التحقق"
                className="grid h-9 w-9 place-items-center rounded-full border border-glass-white-10 text-text-secondary transition-colors hover:bg-[var(--accent-soft)] hover:text-accent"
              >
                {copiedLink ? <Check className="h-[18px] w-[18px]" /> : <Link2 className="h-[18px] w-[18px]" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function VerifyCertificatePage() {
  const [mode, setMode] = useState<Mode>('code');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<CertificateResult[]>([]);
  const autoRan = useRef(false);

  const runSearch = async (m: Mode, q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(false);
    try {
      const data = m === 'code' ? await verifyCertificateByCode(q) : await verifyCertificateByName(q);
      setResults(data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  // رابط مشاركة مباشر: /verify-certificate?code=CERT-XXXX يتحقق تلقائياً
  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    const code = new URLSearchParams(window.location.search).get('code');
    if (code) {
      setMode('code');
      setQuery(code);
      runSearch('code', code);
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    runSearch(mode, query);
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setSearched(false);
    setQuery('');
  };

  const tabClass = (active: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-md)] text-sm font-medium transition-colors',
      active
        ? 'bg-accent text-white'
        : 'bg-[var(--color-bg-secondary)] text-text-secondary border border-glass-white-10 hover:text-text-primary'
    );

  return (
    <main className="section py-16">
      <div className="container max-w-5xl">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-[var(--accent-soft)] text-accent">
            <BadgeCheck className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mb-2 text-2xl font-bold text-text-primary">التحقق من صحة الشهادة</h1>
          <p className="text-sm text-text-muted">
            تحقّق من صحة شهادة إتمام صادرة عن المنصة باستخدام مفتاح الشهادة المطبوع عليها أو باسم الطالب
          </p>
        </div>

        <div className="mx-auto max-w-2xl">
          <div className="mb-5 flex items-center justify-center gap-2">
            <button type="button" onClick={() => switchMode('code')} className={tabClass(mode === 'code')}>
              <Hash className="h-3.5 w-3.5" />
              مفتاح الشهادة
            </button>
            <button type="button" onClick={() => switchMode('name')} className={tabClass(mode === 'name')}>
              <User className="h-3.5 w-3.5" />
              اسم الطالب
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mb-8 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={mode === 'code' ? 'مثال: CERT-7K2F9QRT3A1B' : 'اسم الطالب'}
              dir={mode === 'code' ? 'ltr' : 'rtl'}
              className="flex-1 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-secondary)] px-4 py-3 text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-accent px-6 py-3 text-white transition-colors hover:bg-accent-600 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              تحقق
            </button>
          </form>
        </div>

        {searched && !loading && (
          <div className="space-y-10">
            {results.length === 0 ? (
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] py-10 text-center">
                <XCircle className="h-10 w-10 text-[#F87171]" />
                <p className="font-semibold text-text-primary">
                  {mode === 'code' ? 'مفتاح الشهادة غير صحيح' : 'لا توجد شهادة بهذا الاسم'}
                </p>
                <p className="max-w-sm text-sm text-text-muted">
                  {mode === 'code'
                    ? 'تأكد من كتابة مفتاح الشهادة كما هو مطبوع على الشهادة بالضبط'
                    : 'تأكد من كتابة الاسم بشكل صحيح كما هو مسجّل لدى المنصة، أو أن الطالب لم يُتم الدورة بعد'}
                </p>
              </div>
            ) : (
              results.map((r, i) => <VerifiedCertificate key={`${r.certificateCode ?? 'x'}-${i}`} r={r} />)
            )}
          </div>
        )}
      </div>
    </main>
  );
}
