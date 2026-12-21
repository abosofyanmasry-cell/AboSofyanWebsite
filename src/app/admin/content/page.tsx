'use client';

import { useEffect, useState, useRef } from 'react';
import { getSiteContent, updateSiteContent } from '@/actions/site-content';
import { getCoursesFromDB } from '@/actions/course';
import type { Course } from '@/types';
import { formatPrice } from '@/lib/utils';
import { OCCASION_LIST } from '@/lib/occasions';
import { MAX_PROMO_PERCENT, normalizePromoPercent, priceAfterPercent } from '@/lib/promo-pricing';
import type { SiteContentData } from '@/lib/site-content-defaults';
import type { Ayah } from '@/lib/ayat-pool';
import type { Hadith } from '@/lib/hadith-pool';
import { Button } from '@/components/ui';
import { Save, ImageIcon, Loader2, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { DEFAULT_PROMO_COLOR, readableTextOn, safePromoColor } from '@/components/layout/PromoProvider';
import { PromoBadge } from '@/components/features/PromoBadge';

type Section = keyof SiteContentData;

function TextField({
  label,
  value,
  onChange,
  textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={5}
          className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
        />
      )}
    </div>
  );
}

function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (file: File) => {
    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        onChange(data.url);
      } else {
        setError(data.error || 'فشل رفع الصورة');
      }
    } catch {
      setError('فشل رفع الصورة');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10 overflow-hidden shrink-0 relative">
          {value ? (
            <Image src={value} alt={label} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-text-muted">
              <ImageIcon size={22} />
            </div>
          )}
        </div>
        <div className="flex-1">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleUpload(file);
            }}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            icon={uploading ? <Loader2 size={14} className="animate-spin" /> : <ImageIcon size={14} />}
          >
            {uploading ? 'جاري الرفع...' : 'رفع صورة جديدة'}
          </Button>
          {error && <p className="text-error text-xs mt-1.5">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function AyahManager({
  ayat,
  onChange,
}: {
  ayat: Ayah[];
  onChange: (next: Ayah[]) => void;
}) {
  const addAyah = () => {
    const newAyah: Ayah = {
      id: `ayah-${Date.now()}`,
      text: '',
      surah: '',
      ayah: 1,
    };
    onChange([...ayat, newAyah]);
  };

  const updateAyah = (id: string, field: keyof Ayah, value: string | number) => {
    onChange(ayat.map((a) => (a.id === id ? { ...a, [field]: value } : a)));
  };

  const removeAyah = (id: string) => {
    onChange(ayat.filter((a) => a.id !== id));
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-medium text-text-secondary">الآيات المضافة</label>
        <Button variant="outline" size="sm" onClick={addAyah} icon={<Plus size={14} />}>
          إضافة آية
        </Button>
      </div>

      {ayat.length === 0 ? (
        <p className="text-text-muted text-xs">
          لسه ما ضفتش أي آية. الويدجت مش هيظهر للزوار غير بعد ما تضيف آية واحدة على الأقل.
        </p>
      ) : (
        <div className="space-y-3">
          {ayat.map((a) => (
            <div
              key={a.id}
              className="p-3 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10"
            >
              <div className="flex items-start gap-2 mb-2">
                <textarea
                  value={a.text}
                  onChange={(e) => updateAyah(a.id, 'text', e.target.value)}
                  placeholder="نص الآية"
                  dir="rtl"
                  rows={2}
                  className="flex-1 p-2.5 rounded-[var(--radius-md)] bg-bg text-text-primary border border-glass-white-10 text-sm font-quran"
                />
                <button
                  type="button"
                  onClick={() => removeAyah(a.id)}
                  aria-label="حذف الآية"
                  className="w-9 h-9 shrink-0 flex items-center justify-center rounded-[var(--radius-md)] text-error hover:bg-error/10 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={a.surah}
                  onChange={(e) => updateAyah(a.id, 'surah', e.target.value)}
                  placeholder="اسم السورة"
                  className="p-2 rounded-[var(--radius-md)] bg-bg text-text-primary border border-glass-white-10 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={a.ayah}
                  onChange={(e) => updateAyah(a.id, 'ayah', Number(e.target.value) || 0)}
                  placeholder="رقم الآية"
                  className="p-2 rounded-[var(--radius-md)] bg-bg text-text-primary border border-glass-white-10 text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HadithManager({
  hadith,
  onChange,
}: {
  hadith: Hadith[];
  onChange: (next: Hadith[]) => void;
}) {
  const addHadith = () => {
    const newHadith: Hadith = {
      id: `hadith-${Date.now()}`,
      text: '',
      narrator: '',
      source: '',
    };
    onChange([...hadith, newHadith]);
  };

  const updateHadith = (id: string, field: keyof Hadith, value: string) => {
    onChange(hadith.map((h) => (h.id === id ? { ...h, [field]: value } : h)));
  };

  const removeHadith = (id: string) => {
    onChange(hadith.filter((h) => h.id !== id));
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <label className="block text-sm font-medium text-text-secondary">الأحاديث المضافة</label>
        <Button variant="outline" size="sm" onClick={addHadith} icon={<Plus size={14} />}>
          إضافة حديث
        </Button>
      </div>

      {hadith.length === 0 ? (
        <p className="text-text-muted text-xs">
          لسه ما ضفتش أي حديث. لو مفيش أحاديث ولا آيات مضافة، الويدجت مش هيظهر للزوار.
        </p>
      ) : (
        <div className="space-y-3">
          {hadith.map((h) => (
            <div
              key={h.id}
              className="p-3 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10"
            >
              <div className="flex items-start gap-2 mb-2">
                <textarea
                  value={h.text}
                  onChange={(e) => updateHadith(h.id, 'text', e.target.value)}
                  placeholder="نص الحديث"
                  dir="rtl"
                  rows={2}
                  className="flex-1 p-2.5 rounded-[var(--radius-md)] bg-bg text-text-primary border border-glass-white-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeHadith(h.id)}
                  aria-label="حذف الحديث"
                  className="w-9 h-9 shrink-0 flex items-center justify-center rounded-[var(--radius-md)] text-error hover:bg-error/10 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={h.narrator}
                  onChange={(e) => updateHadith(h.id, 'narrator', e.target.value)}
                  placeholder="الراوي (مثال: أبو هريرة)"
                  className="p-2 rounded-[var(--radius-md)] bg-bg text-text-primary border border-glass-white-10 text-sm"
                />
                <input
                  type="text"
                  value={h.source}
                  onChange={(e) => updateHadith(h.id, 'source', e.target.value)}
                  placeholder="المصدر (مثال: رواه البخاري)"
                  className="p-2 rounded-[var(--radius-md)] bg-bg text-text-primary border border-glass-white-10 text-sm"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** تحويل ISO (UTC) ↔ قيمة input من نوع datetime-local بتوقيت جهاز المدير */
function isoToLocalInput(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function localInputToIso(v: string): string {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function DateTimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (iso: string) => void;
}) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
      <input
        type="datetime-local"
        value={isoToLocalInput(value)}
        onChange={(e) => onChange(localInputToIso(e.target.value))}
        className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
      />
    </div>
  );
}

function ColorField({
  label,
  value,
  defaultHex,
  onChange,
}: {
  label: string;
  value: string;
  defaultHex: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={value || defaultHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-12 h-11 rounded-[var(--radius-md)] border border-glass-white-10 bg-bg-secondary cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={value}
          placeholder={defaultHex}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
        />
        {value && (
          <Button variant="outline" size="sm" onClick={() => onChange('')}>
            افتراضي
          </Button>
        )}
      </div>
    </div>
  );
}

export default function AdminContentPage() {
  const [content, setContent] = useState<SiteContentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  // قائمة الدورات لاختيار الدورات المشمولة بالخصم الموسمي
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [coursePickerOpen, setCoursePickerOpen] = useState<string | null>(null);

  useEffect(() => {
    getSiteContent().then((data) => {
      setContent(data);
      setLoading(false);
    });
    getCoursesFromDB({ type: 'all' })
      .then(setAllCourses)
      .catch(() => setAllCourses([]));
  }, []);

  const updateField = (
    section: Section,
    field: string,
    value: string | number | boolean | string[] | Ayah[] | Hadith[]
  ) => {
    setContent((prev) => {
      if (!prev) return prev;
      return { ...prev, [section]: { ...(prev[section] as any), [field]: value } };
    });
    setSaved(false);
  };

  const handleSave = async () => {
    if (!content) return;
    setError('');
    for (const key of ['promo', 'promoIntl'] as const) {
    const promo = content[key];
    const who = key === 'promoIntl' ? ' (عرض الأجانب)' : '';
    if (promo?.enabled) {
      if (!promo.name.trim()) return setError('اسم المناسبة مطلوب لتفعيل الخصم الموسمي' + who);
      if (!promo.endAt) return setError('تاريخ ووقت نهاية الخصم مطلوبان لتفعيل الخصم الموسمي' + who);
      if (promo.startAt && Date.parse(promo.endAt) <= Date.parse(promo.startAt)) {
        return setError('وقت نهاية الخصم يجب أن يكون بعد وقت البداية' + who);
      }
      const percent = normalizePromoPercent(promo.discountPercent);
      if (percent <= 0 || percent > MAX_PROMO_PERCENT) {
        return setError(`نسبة الخصم يجب أن تكون بين 1 و${MAX_PROMO_PERCENT}%` + who);
      }
      if (!promo.courseIds?.length) return setError('أضف دورة واحدة على الأقل للخصم الموسمي' + who);
    }
    }
    const occ = content.occasion;
    if (occ?.enabled) {
      if (!occ.endAt) return setError('تاريخ ووقت نهاية المناسبة مطلوبان لتفعيلها');
      if (occ.startAt && Date.parse(occ.endAt) <= Date.parse(occ.startAt)) {
        return setError('وقت نهاية المناسبة يجب أن يكون بعد وقت البداية');
      }
    }
    setSaving(true);
    const result = await updateSiteContent(content);
    setSaving(false);
    if (result.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } else {
      setError(result.error || 'حدث خطأ أثناء الحفظ');
    }
  };

  if (loading || !content) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-accent" size={28} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">محتوى الموقع</h1>
          <p className="text-text-secondary text-sm">
            تحكم في النصوص والصور الظاهرة في الصفحة الرئيسية. الأسعار تُدار من صفحة{' '}
            <span className="text-accent">الدورات والخصومات</span>.
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          icon={saving ? <Loader2 size={16} className="animate-spin" /> : saved ? <CheckCircle2 size={16} /> : <Save size={16} />}
        >
          {saving ? 'جاري الحفظ...' : saved ? 'تم الحفظ' : 'حفظ التغييرات'}
        </Button>
      </div>

      {error && (
        <div className="mb-6 p-3 rounded-[var(--radius-md)] bg-error/10 text-error text-sm">{error}</div>
      )}

      <div className="grid gap-6">
        {/* Header Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">شعار الهيدر</h2>
          <p className="text-text-secondary text-xs mb-4">
            ارفع شعارًا لكل ثيم يظهر بجانب اسم الموقع في الشريط العلوي. اسم الموقع يبقى ظاهرًا دائمًا؛ اترك الحقل فارغاً لعدم إظهار أي شعار. لو لم يتم رفع شعار للثيم الداكن، سيُستخدم شعار الثيم الفاتح تلقائيًا.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <ImageField label="شعار الثيم الفاتح (اختياري)" value={content.header.brandImage} onChange={(v) => updateField('header', 'brandImage', v)} />
              {content.header.brandImage && (
                <Button variant="outline" size="sm" onClick={() => updateField('header', 'brandImage', '')}>
                  إزالة الشعار
                </Button>
              )}
            </div>
            <div>
              <ImageField label="شعار الثيم الداكن (اختياري)" value={content.header.brandImageDark} onChange={(v) => updateField('header', 'brandImageDark', v)} />
              {content.header.brandImageDark && (
                <Button variant="outline" size="sm" onClick={() => updateField('header', 'brandImageDark', '')}>
                  إزالة الشعار
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* Seasonal Promo Sections — المصريون (promo) والأجانب (promoIntl) منفصلان تمامًا */}
        {(['promo', 'promoIntl'] as const).map((key) => {
          const cfg = content[key];
          const intl = key === 'promoIntl';
          return (
        <section key={key} className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">{intl ? 'الخصم الموسمي للأجانب (غير المصريين)' : 'الخصومات الموسمية (للمصريين)'}</h2>
          <p className="text-text-secondary text-xs mb-4">
            شريط ترويجي بعدّاد تنازلي أعلى الهيدر + خصم بنسبة مئوية يُطبَّق على الدورات التي تضيفها هنا، مع شارة على
            بطاقاتها. يظهر أثناء الفترة المحددة فقط ويختفي تلقائيًا عند انتهائها. الأوقات بتوقيت جهازك الحالي.{' '}
            <b>
              {intl
                ? 'هذا العرض يظهر للزوار غير المصريين فقط (على سعر الدولار) ولا يراه المصريون.'
                : 'هذا العرض يظهر للمصريين فقط ولا يراه الزوار غير المصريين.'}
            </b>
          </p>

          <label className="flex items-center gap-3 mb-5 cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={cfg.enabled}
              onChange={(e) => updateField(key, 'enabled', e.target.checked)}
              className="w-5 h-5 accent-accent"
            />
            <span className="text-sm font-medium text-text-primary">{intl ? 'تفعيل خصم الأجانب' : 'تفعيل الخصم الموسمي'}</span>
          </label>

          <div className="grid sm:grid-cols-2 gap-x-4">
            <TextField
              label="اسم المناسبة (مثل: الجمعة البيضاء)"
              value={cfg.name}
              onChange={(v) => updateField(key, 'name', v)}
            />
            <ColorField
              label="لون شارة الخصم"
              value={cfg.color}
              defaultHex={DEFAULT_PROMO_COLOR}
              onChange={(v) => updateField(key, 'color', v)}
            />
            <DateTimeField
              label="بداية الخصم"
              value={cfg.startAt}
              onChange={(v) => updateField(key, 'startAt', v)}
            />
            <DateTimeField
              label="نهاية الخصم"
              value={cfg.endAt}
              onChange={(v) => updateField(key, 'endAt', v)}
            />
            <div className="mb-4">
              <label className="block text-sm font-medium text-text-secondary mb-1.5">
                نسبة الخصم (%) — من 1 إلى {MAX_PROMO_PERCENT}
              </label>
              <input
                type="number"
                min={1}
                max={MAX_PROMO_PERCENT}
                step={1}
                inputMode="numeric"
                value={cfg.discountPercent || ''}
                placeholder="مثال: 30"
                onChange={(e) => updateField(key, 'discountPercent', normalizePromoPercent(e.target.value))}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>
          </div>

          {/* الدورات المشمولة بالخصم */}
          <div className="mb-5">
            <div className="flex items-center justify-between gap-3 mb-2">
              <label className="block text-sm font-medium text-text-secondary">الدورات المشمولة بالخصم</label>
              <Button
                variant="outline"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => setCoursePickerOpen((o) => (o === key ? null : key))}
              >
                إضافة دورة
              </Button>
            </div>

            {/* قائمة الاختيار — تظهر عند الضغط على «إضافة دورة» */}
            {coursePickerOpen === key && (
              <div className="mb-3 max-h-64 overflow-y-auto rounded-[var(--radius-md)] border border-glass-white-10 bg-bg-secondary">
                {(() => {
                  const selected = new Set(cfg.courseIds ?? []);
                  const available = allCourses.filter((c) => !selected.has(c._id));
                  if (available.length === 0) {
                    return (
                      <p className="p-3 text-sm text-text-secondary">
                        {allCourses.length === 0 ? 'لا توجد دورات.' : 'تمت إضافة كل الدورات.'}
                      </p>
                    );
                  }
                  return available.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => {
                        updateField(key, 'courseIds', [...(cfg.courseIds ?? []), c._id]);
                        setCoursePickerOpen(null);
                      }}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-right text-sm text-text-primary hover:bg-glass-white-6 border-b border-glass-white-10 last:border-b-0"
                    >
                      <span className="truncate">{c.title}</span>
                      <span className="shrink-0 text-xs text-text-secondary">{intl ? (c.priceUSD && c.priceUSD > 0 ? formatPrice(c.priceUSD, 'USD') : 'بدون سعر دولار') : formatPrice(c.price)}</span>
                    </button>
                  ));
                })()}
              </div>
            )}

            {/* الدورات المضافة */}
            {(cfg.courseIds ?? []).length === 0 ? (
              <p className="text-xs text-text-secondary">لم تتم إضافة أي دورة بعد.</p>
            ) : (
              <ul className="space-y-2">
                {(cfg.courseIds ?? []).map((id) => {
                  const course = allCourses.find((c) => c._id === id);
                  const percent = normalizePromoPercent(cfg.discountPercent);
                  const cur = intl ? 'USD' : 'EGP';
                  const basePrice = course ? (intl ? course.priceUSD ?? 0 : course.price) : 0;
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-bg-secondary px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {course ? course.title : 'دورة محذوفة أو غير متاحة'}
                        </p>
                        {course && intl && !(basePrice > 0) && (
                          <p className="text-xs text-warning mt-0.5">
                            لا يوجد سعر بالدولار لهذه الدورة — لن يُطبَّق عليها الخصم بالدولار.
                          </p>
                        )}
                        {course && (basePrice > 0 || !intl) && (
                          <p className="text-xs text-text-secondary mt-0.5">
                            {percent > 0 ? (
                              <>
                                <span className="line-through">{formatPrice(basePrice, cur)}</span>
                                {' ← '}
                                <span className="font-bold text-success">
                                  {formatPrice(priceAfterPercent(basePrice, percent), cur)}
                                </span>
                              </>
                            ) : (
                              formatPrice(basePrice, cur)
                            )}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<Trash2 size={14} />}
                        onClick={() =>
                          updateField(
                            key,
                            'courseIds',
                            (cfg.courseIds ?? []).filter((x) => x !== id)
                          )
                        }
                      >
                        إزالة
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {cfg.name.trim() && (
            <div className="mt-1">
              <span className="block text-xs text-text-secondary mb-1.5">معاينة الشارة (كما ستظهر على بطاقة الدورة)</span>
              {normalizePromoPercent(cfg.discountPercent) > 0 ? (
                <div className="relative h-[160px] w-full max-w-[260px] overflow-hidden rounded-[var(--radius-lg)] bg-gradient-to-br from-slate-700 to-slate-900">
                  <PromoBadge
                    name={cfg.name.trim()}
                    percent={normalizePromoPercent(cfg.discountPercent)}
                    color={safePromoColor(cfg.color)}
                    textColor={readableTextOn(cfg.color)}
                    className="absolute left-0 top-0"
                  />
                </div>
              ) : (
                <p className="text-xs text-text-muted">حدّد نسبة الخصم لتظهر معاينة الشارة.</p>
              )}
            </div>
          )}
        </section>
          );
        })}

        {/* Occasion Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">مناسبات الموقع</h2>
          <p className="text-text-secondary text-xs mb-4">
            زخارف خفيفة فوق ثيم الموقع (الهيدر والفوتر والهيرو وعناوين الأقسام وبطاقات المحتوى) أثناء الفترة المحددة،
            ثم يعود الموقع لشكله الأصلي تلقائيًا. حدّد التواريخ يدويًا لأن بداية رمضان والعيد تختلف حسب رؤية الهلال.
            الأوقات بتوقيت جهازك الحالي.
          </p>

          <label className="flex items-center gap-3 mb-5 cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={content.occasion.enabled}
              onChange={(e) => updateField('occasion', 'enabled', e.target.checked)}
              className="w-5 h-5 accent-accent"
            />
            <span className="text-sm font-medium text-text-primary">تفعيل مناسبة الموقع</span>
          </label>

          <div className="mb-4">
            <span className="block text-sm font-medium text-text-secondary mb-1.5">المناسبة</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {OCCASION_LIST.map((o) => {
                const selected = content.occasion.type === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => updateField('occasion', 'type', o.id)}
                    className={`rounded-[var(--radius-md)] border px-4 py-3 text-sm font-semibold transition-colors ${
                      selected
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-glass-white-10 bg-bg-secondary text-text-primary hover:bg-glass-white-6'
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-x-4">
            <DateTimeField
              label="بداية المناسبة"
              value={content.occasion.startAt}
              onChange={(v) => updateField('occasion', 'startAt', v)}
            />
            <DateTimeField
              label="نهاية المناسبة"
              value={content.occasion.endAt}
              onChange={(v) => updateField('occasion', 'endAt', v)}
            />
          </div>
        </section>

        {/* Site Theme Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">ثيم الموقع</h2>
          <p className="text-text-secondary text-xs mb-4">اختر الثيم الذي يظهر لكل الزوار، ثم احفظ التغييرات.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {([['modern', 'الثيم الحديث'], ['classic', 'الثيم القديم']] as const).map(([value, label]) => {
              const active = (content.theme.design || 'modern') === value;
              return (
                <button key={value} type="button" aria-pressed={active} onClick={() => updateField('theme', 'design', value)}
                  className={`p-4 rounded-[var(--radius-md)] border-2 font-bold text-text-primary ${active ? 'border-accent' : 'border-glass-white-10'}`}>
                  {label}{active && ' ✓'}
                </button>
              );
            })}
          </div>
        </section>

        {/* Site Colors Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">ألوان الموقع</h2>
          <p className="text-text-secondary text-xs mb-4">
            غيّر اللون الأساسي (البرتقالي) واللون الثانوي (الكحلي) الظاهرين في كل الموقع. اضغط
            &quot;افتراضي&quot; للرجوع للون الأصلي.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <ColorField
              label="اللون الأساسي (Accent)"
              value={content.theme.accentColor}
              defaultHex="#F97316"
              onChange={(v) => updateField('theme', 'accentColor', v)}
            />
            <ColorField
              label="اللون الثانوي (Navy)"
              value={content.theme.navyColor}
              defaultHex="#1E1B4B"
              onChange={(v) => updateField('theme', 'navyColor', v)}
            />
          </div>
        </section>

        {/* Quran Ayah Widget Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">ويدجت الآية والحديث</h2>
          <p className="text-text-secondary text-xs mb-4">
            تحكم في الآيات والأحاديث الظاهرة للزوار. الويدجت بيختار عشوائيًا بين كل الآيات
            والأحاديث اللي تضيفها (يعني ممكن يظهر مرة آية ومرة حديث) إلا لو ثبّتّ عنصر معين، ومدة
            بقاء العنصر على الشاشة والفاصل الزمني بين كل ظهور وآخر بيتحكم فيهم من هنا كمان.
          </p>

          <AyahManager
            ayat={content.quranWidget.customAyat || []}
            onChange={(next) => updateField('quranWidget', 'customAyat', next)}
          />

          <HadithManager
            hadith={content.hadithWidget?.customHadith || []}
            onChange={(next) => updateField('hadithWidget', 'customHadith', next)}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="mb-4">
              <label className="block text-sm font-medium text-text-secondary mb-1.5">تثبيت آية معينة</label>
              <select
                value={content.quranWidget.selectedAyahId || ''}
                onChange={(e) => {
                  updateField('quranWidget', 'selectedAyahId', e.target.value);
                  if (e.target.value) updateField('hadithWidget', 'selectedHadithId', '');
                }}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              >
                <option value="">بدون تثبيت (عشوائي بين الآيات والأحاديث)</option>
                {(content.quranWidget.customAyat || []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.text || '(بدون نص بعد)'} — سورة {a.surah || '؟'} ({a.ayah || '؟'})
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-text-secondary mb-1.5">تثبيت حديث معين</label>
              <select
                value={content.hadithWidget?.selectedHadithId || ''}
                onChange={(e) => {
                  updateField('hadithWidget', 'selectedHadithId', e.target.value);
                  if (e.target.value) updateField('quranWidget', 'selectedAyahId', '');
                }}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              >
                <option value="">بدون تثبيت (عشوائي بين الآيات والأحاديث)</option>
                {(content.hadithWidget?.customHadith || []).map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.text || '(بدون نص بعد)'} — {h.source || '؟'}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className="text-text-muted text-xs -mt-2 mb-4">
            اترك الاختيارين فارغين ليظهر عنصر عشوائي (آية أو حديث) في كل مرة. تثبيت أحدهما يلغي تثبيت الآخر تلقائيًا.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="mb-4">
              <label className="block text-sm font-medium text-text-secondary mb-1.5">مدة الظهور (بالثواني)</label>
              <input
                type="number"
                min={3}
                value={Math.round((content.quranWidget.showDurationMs || 15000) / 1000)}
                onChange={(e) =>
                  updateField('quranWidget', 'showDurationMs', Math.max(3, Number(e.target.value) || 0) * 1000)
                }
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
              <p className="text-text-muted text-xs mt-1.5">كم ثانية يبقى العنصر (آية أو حديث) ظاهرًا قبل أن يختفي تلقائياً.</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-text-secondary mb-1.5">الفاصل الزمني بين الظهورات (بالدقائق)</label>
              <input
                type="number"
                min={1}
                value={Math.round((content.quranWidget.intervalMs || 15 * 60 * 1000) / 60000)}
                onChange={(e) =>
                  updateField('quranWidget', 'intervalMs', Math.max(1, Number(e.target.value) || 0) * 60000)
                }
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
              <p className="text-text-muted text-xs mt-1.5">كل كم دقيقة يظهر عنصر جديد للزائر.</p>
            </div>
          </div>
        </section>
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">القسم الرئيسي (Hero)</h2>
          <div className="mb-6 flex items-center justify-between gap-4 rounded-[var(--radius-md)] border border-glass-white-10 bg-bg-secondary p-4">
            <div>
              <p className="text-sm font-semibold text-text-primary">خلفية الهيرو (المكتب الليلي)</p>
              <p className="text-xs text-text-muted mt-1">
                خلفية بنفسجية ليلية (رفوف كتب ومصباح ونافذة بقمر ومسجد) خلف قسم الهيرو في الصفحة الرئيسية. أوقفها للرجوع للخلفية العادية.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={content.heroBackground?.enabled ?? true}
              aria-label="تفعيل خلفية الهيرو"
              onClick={() => updateField('heroBackground', 'enabled', !(content.heroBackground?.enabled ?? true))}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                (content.heroBackground?.enabled ?? true) ? 'bg-accent' : 'bg-glass-white-15'
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  (content.heroBackground?.enabled ?? true) ? 'right-6' : 'right-1'
                }`}
              />
            </button>
          </div>
          <TextField label="الشارة العلوية" value={content.hero.topBadge} onChange={(v) => updateField('hero', 'topBadge', v)} />
          <TextField label="العنوان الرئيسي" value={content.hero.headline} onChange={(v) => updateField('hero', 'headline', v)} textarea />
          <TextField label="السطر المميز (اسم أبو سفيان)" value={content.hero.accentLine} onChange={(v) => updateField('hero', 'accentLine', v)} />
          <TextField label="العنوان الفرعي" value={content.hero.subheadline} onChange={(v) => updateField('hero', 'subheadline', v)} textarea />
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="نص الزر الأساسي" value={content.hero.primaryCtaLabel} onChange={(v) => updateField('hero', 'primaryCtaLabel', v)} />
            <TextField label="رابط الزر الأساسي" value={content.hero.primaryCtaHref} onChange={(v) => updateField('hero', 'primaryCtaHref', v)} />
            <TextField label="نص الزر الثانوي" value={content.hero.secondaryCtaLabel || ''} onChange={(v) => updateField('hero', 'secondaryCtaLabel', v)} />
            <TextField label="رابط الزر الثانوي" value={content.hero.secondaryCtaHref || ''} onChange={(v) => updateField('hero', 'secondaryCtaHref', v)} />
          </div>
          <ImageField label="الصورة الرئيسية" value={content.hero.primaryImage} onChange={(v) => updateField('hero', 'primaryImage', v)} />
        </section>

        {/* Services Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">قسم الخدمات</h2>
          <TextField label="العنوان" value={content.servicesSection.title} onChange={(v) => updateField('servicesSection', 'title', v)} />
          <TextField label="الوصف" value={content.servicesSection.description} onChange={(v) => updateField('servicesSection', 'description', v)} />
        </section>

        {/* About Bio Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">قسم نبذة عن أبو سفيان</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="الاسم" value={content.aboutBio.name} onChange={(v) => updateField('aboutBio', 'name', v)} />
            <TextField label="اللقب / التخصص" value={content.aboutBio.title} onChange={(v) => updateField('aboutBio', 'title', v)} />
          </div>
          <TextField label="النبذة" value={content.aboutBio.bio} onChange={(v) => updateField('aboutBio', 'bio', v)} textarea />
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="نص الزر" value={content.aboutBio.ctaLabel} onChange={(v) => updateField('aboutBio', 'ctaLabel', v)} />
            <TextField label="رابط الزر" value={content.aboutBio.ctaHref} onChange={(v) => updateField('aboutBio', 'ctaHref', v)} />
          </div>
          <ImageField label="الصورة" value={content.aboutBio.imageSrc} onChange={(v) => updateField('aboutBio', 'imageSrc', v)} />
        </section>

        {/* CTA Banner Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">بانر الدعوة للعمل</h2>
          <TextField label="العنوان" value={content.ctaBanner.heading} onChange={(v) => updateField('ctaBanner', 'heading', v)} />
          <TextField label="العنوان الفرعي" value={content.ctaBanner.subheading} onChange={(v) => updateField('ctaBanner', 'subheading', v)} />
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="نص الزر" value={content.ctaBanner.ctaLabel} onChange={(v) => updateField('ctaBanner', 'ctaLabel', v)} />
            <TextField label="رابط الزر" value={content.ctaBanner.ctaHref} onChange={(v) => updateField('ctaBanner', 'ctaHref', v)} />
          </div>
        </section>

        {/* Closing Section */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">القسم الختامي</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="العنوان" value={content.closingSection.heading} onChange={(v) => updateField('closingSection', 'heading', v)} />
            <TextField label="الجزء المميز من العنوان" value={content.closingSection.highlightedText} onChange={(v) => updateField('closingSection', 'highlightedText', v)} />
          </div>
          <TextField label="العنوان الفرعي" value={content.closingSection.subheading} onChange={(v) => updateField('closingSection', 'subheading', v)} textarea />
        </section>

        {/* About Page Section (/about) */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">صفحة &quot;عن أبو سفيان&quot;</h2>
          <p className="text-text-secondary text-xs mb-4">
            محتوى صفحة /about كاملة — الصورة، النبذة، الرؤية والرسالة.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="الاسم" value={content.aboutPage.name} onChange={(v) => updateField('aboutPage', 'name', v)} />
            <TextField label="اللقب / التخصص" value={content.aboutPage.title} onChange={(v) => updateField('aboutPage', 'title', v)} />
          </div>
          <ImageField label="صورة الصفحة" value={content.aboutPage.photoSrc} onChange={(v) => updateField('aboutPage', 'photoSrc', v)} />
          <TextField label="النبذة (كل فقرة في سطر منفصل)" value={content.aboutPage.bio} onChange={(v) => updateField('aboutPage', 'bio', v)} textarea />
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField label="عنوان الرؤية" value={content.aboutPage.visionTitle} onChange={(v) => updateField('aboutPage', 'visionTitle', v)} />
            <TextField label="عنوان الرسالة" value={content.aboutPage.missionTitle} onChange={(v) => updateField('aboutPage', 'missionTitle', v)} />
          </div>
          <TextField label="نص الرؤية" value={content.aboutPage.visionText} onChange={(v) => updateField('aboutPage', 'visionText', v)} textarea />
          <TextField label="نص الرسالة" value={content.aboutPage.missionText} onChange={(v) => updateField('aboutPage', 'missionText', v)} textarea />
        </section>

        {/* Consultations Page Hero Section (/consultations) */}
        <section className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6">
          <h2 className="text-lg font-semibold text-text-primary mb-1">صفحة الاستشارات — الهيدر</h2>
          <p className="text-text-secondary text-xs mb-4">
            العنوان والوصف الظاهرين أعلى صفحة /consultations. أسعار ومحتوى الباقات نفسها تُدار من
            صفحة <span className="text-accent">باقات الاستشارات</span> في القائمة الجانبية.
          </p>
          <TextField label="العنوان" value={content.consultationsHero.headline} onChange={(v) => updateField('consultationsHero', 'headline', v)} />
          <TextField label="الوصف" value={content.consultationsHero.subheadline} onChange={(v) => updateField('consultationsHero', 'subheadline', v)} textarea />
        </section>
      </div>

      <div className="mt-6 flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving}
          icon={saving ? <Loader2 size={16} className="animate-spin" /> : saved ? <CheckCircle2 size={16} /> : <Save size={16} />}
        >
          {saving ? 'جاري الحفظ...' : saved ? 'تم الحفظ' : 'حفظ التغييرات'}
        </Button>
      </div>
    </div>
  );
}
