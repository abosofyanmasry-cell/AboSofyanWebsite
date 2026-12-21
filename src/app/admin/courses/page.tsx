'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getCoursesFromDB,
  createCourse,
  updateCourse,
  deleteCourse,
  type CreateCourseInput,
} from '@/actions/course';
import { Button, PriceDisplay, TopScrollTable } from '@/components/ui';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Percent,
  Image as ImageIcon,
} from 'lucide-react';
import type { Course } from '@/types';
import { cn } from '@/lib/utils';
import { formatClock, parseClockInput } from '@/lib/learning-utils';

type FormMode = 'idle' | 'add' | 'edit';

interface SectionForm {
  _id: string;
  title: string;
  order: number;
  lessons: LessonForm[];
}

interface LessonForm {
  _id: string;
  title: string;
  duration: string;
  isPreview: boolean;
  order: number;
  videoUrl: string;
  resources: { title: string; url: string }[];
  description: string;
  chapters: { title: string; time: number }[];
}

/** حقل وقت الفصل: يقبل 3:45 أو 1:02:10 ويحفظ بالثواني */
function ChapterTimeInput({ value, onCommit }: { value: number; onCommit: (seconds: number) => void }) {
  const [text, setText] = useState(formatClock(value));
  const [invalid, setInvalid] = useState(false);
  return (
    <input
      type="text"
      value={text}
      dir="ltr"
      inputMode="numeric"
      placeholder="0:00"
      onChange={(e) => {
        setText(e.target.value);
        const parsed = parseClockInput(e.target.value);
        setInvalid(parsed === null);
        if (parsed !== null) onCommit(parsed);
      }}
      onBlur={() => {
        const parsed = parseClockInput(text);
        if (parsed !== null) setText(formatClock(parsed));
      }}
      aria-label="وقت بداية الفصل"
      className={`w-20 p-1.5 rounded bg-bg-secondary text-text-primary border text-xs text-center tabular-nums outline-none focus:border-accent ${
        invalid ? 'border-error' : 'border-glass-white-15'
      }`}
    />
  );
}

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

const emptyCourseForm: CreateCourseInput = {
  title: '',
  slug: '',
  description: '',
  type: 'course',
  price: 0,
  originalPrice: undefined,
  priceUSD: undefined,
  originalPriceUSD: undefined,
  thumbnail: '',
  promoVideoUrl: '',
  categories: [],
  instructor: { name: 'أبو سفيان', title: '', avatar: '' },
  curriculum: [],
  duration: '',
  badge: undefined,
  learnings: [],
  prerequisites: [],
  targetAudience: [],
  showReviews: true,
};

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<FormMode>('idle');
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateCourseInput>({ ...emptyCourseForm });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [discountEnabled, setDiscountEnabled] = useState(false);
  const [discountPercent, setDiscountPercent] = useState('');
  const [quickDiscountBusyId, setQuickDiscountBusyId] = useState<string | null>(null);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);
  const [uploadingResourceKey, setUploadingResourceKey] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    const data = await getCoursesFromDB({ type: 'all' });
    setCourses(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const resetForm = () => {
    setForm({ ...emptyCourseForm });
    setDiscountEnabled(false);
    setDiscountPercent('');
    setMode('idle');
    setEditId(null);
    setSaveError('');
    setUploadError('');
  };

  const openAdd = () => {
    resetForm();
    setDiscountEnabled(false);
    setDiscountPercent('');
    setMode('add');
  };

  // نسبة الخصم = ((السعر الأصلي - السعر النهائي) / السعر الأصلي) × 100
  const applyDiscountPercent = (percentStr: string) => {
    setDiscountPercent(percentStr);
    const original = Number(form.originalPrice) || 0;
    const percent = Number(percentStr);
    if (!original || !percentStr || isNaN(percent) || percent <= 0 || percent >= 100) return;
    const finalPrice = Math.round(original - (original * percent) / 100);
    setForm((p) => ({ ...p, price: finalPrice }));
  };

  // إعادة حساب النسبة إذا تم تغيير السعر الأصلي يدويًا والخصم مفعّل
  const handleOriginalPriceChange = (value: string) => {
    const original = value ? Number(value) : undefined;
    setForm((p) => ({ ...p, originalPrice: original }));
    if (discountEnabled && original && discountPercent) {
      const percent = Number(discountPercent);
      if (!isNaN(percent) && percent > 0 && percent < 100) {
        setForm((p) => ({ ...p, price: Math.round(original - (original * percent) / 100) }));
      }
    }
  };

  const toggleDiscount = (enabled: boolean) => {
    setDiscountEnabled(enabled);
    if (!enabled) {
      // إلغاء الخصم: السعر النهائي = السعر الأصلي (أو يبقى كما هو لو مفيش سعر أصلي)
      setDiscountPercent('');
      setForm((p) => ({ ...p, originalPrice: undefined }));
    } else if (!form.originalPrice) {
      // تفعيل الخصم لأول مرة: اعتبر السعر الحالي هو السعر الأصلي مبدئيًا
      setForm((p) => ({ ...p, originalPrice: p.price || undefined }));
    }
  };

  const openEdit = (course: Course) => {
    setForm({
      title: course.title,
      slug: course.slug,
      description: course.description,
      type: course.type,
      price: course.price,
      originalPrice: course.originalPrice,
      priceUSD: course.priceUSD,
      originalPriceUSD: course.originalPriceUSD,
      thumbnail: course.thumbnail,
      promoVideoUrl: course.promoVideoUrl || '',
      categories: course.categories || [],
      instructor: course.instructor || { name: 'أبو سفيان', title: '', avatar: '' },
      curriculum: (course.curriculum || []).map((s) => ({
        _id: s._id,
        title: s.title,
        order: s.order,
        lessons: s.lessons.map((l) => ({
          _id: l._id,
          title: l.title,
          duration: l.duration,
          isPreview: l.isPreview,
          order: l.order,
          videoUrl: l.videoUrl || '',
          resources: l.resources || [],
          description: l.description || '',
          chapters: (l.chapters || []).map((c) => ({ title: c.title, time: c.time })),
        })),
      })),
      duration: course.duration || '',
      badge: course.badge,
      learnings: course.learnings || [],
      prerequisites: course.prerequisites || [],
      targetAudience: course.targetAudience || [],
      showReviews: course.showReviews ?? true,
    });
    const hasDiscount = !!course.originalPrice && course.originalPrice > course.price;
    setDiscountEnabled(hasDiscount);
    setDiscountPercent(
      hasDiscount ? String(Math.round(((course.originalPrice! - course.price) / course.originalPrice!) * 100)) : ''
    );
    setEditId(course._id);
    setMode('edit');
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');

    if (!form.title.trim()) {
      setSaveError('عنوان الدورة مطلوب');
      setSaving(false);
      return;
    }

    if (!form.slug.trim()) {
      setSaveError('الرابط (slug) مطلوب');
      setSaving(false);
      return;
    }

    const payload: CreateCourseInput = {
      ...form,
      price: Number(form.price),
      originalPrice: form.originalPrice ? Number(form.originalPrice) : undefined,
      priceUSD: form.priceUSD ? Number(form.priceUSD) : undefined,
      originalPriceUSD: form.originalPriceUSD ? Number(form.originalPriceUSD) : undefined,
      // نحذف الفصول بدون عنوان قبل الحفظ
      curriculum: form.curriculum?.map((sec) => ({
        ...sec,
        lessons: sec.lessons.map((l) => ({
          ...l,
          chapters: (l.chapters || [])
            .filter((c) => c.title.trim())
            .map((c) => ({ title: c.title.trim(), time: c.time })),
        })),
      })),
    };

    let result;
    if (mode === 'add') {
      result = await createCourse(payload);
    } else {
      result = await updateCourse(editId!, payload);
    }

    setSaving(false);

    if (result.success) {
      resetForm();
      await loadCourses();
    } else {
      setSaveError(result.error || 'فشل الحفظ');
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deleteCourse(id);
    if (result.success) {
      setDeleteConfirm(null);
      await loadCourses();
    }
  };

  const handleQuickDiscount = async (course: Course) => {
    setQuickDiscountBusyId(course._id);
    const hasDiscount = !!course.originalPrice && course.originalPrice > course.price;
    const payload: Partial<CreateCourseInput> = hasDiscount
      ? { price: course.originalPrice, originalPrice: undefined }
      : { originalPrice: course.price, price: Math.round(course.price * 0.8) };
    await updateCourse(course._id, payload);
    await loadCourses();
    setQuickDiscountBusyId(null);
  };

  const handleResourceFileUpload = async (
    sectionIndex: number,
    lessonIndex: number,
    resourceIndex: number,
    file: File
  ) => {
    const key = `${sectionIndex}-${lessonIndex}-${resourceIndex}`;
    setUploadError('');
    setUploadingResourceKey(key);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.success) {
        setForm((prev) => {
          const sections = [...prev.curriculum!];
          const lessons = [...sections[sectionIndex].lessons];
          const resources = [...(lessons[lessonIndex].resources || [])];
          resources[resourceIndex] = {
            ...resources[resourceIndex],
            url: data.url,
            title: resources[resourceIndex]?.title || file.name,
          };
          lessons[lessonIndex] = { ...lessons[lessonIndex], resources };
          sections[sectionIndex] = { ...sections[sectionIndex], lessons };
          return { ...prev, curriculum: sections };
        });
      } else {
        setUploadError(data.error || 'فشل رفع الملف');
      }
    } catch {
      setUploadError('فشل رفع الملف، تأكد من اتصالك بالإنترنت');
    } finally {
      setUploadingResourceKey(null);
    }
  };

  const handleThumbnailUpload = async (file: File) => {
    setUploadError('');

    if (!file.type.startsWith('image/')) {
      setUploadError('من فضلك اختر ملف صورة صالح');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('حجم الصورة كبير جدًا (الحد الأقصى 5 ميجابايت)');
      return;
    }

    setUploadingThumbnail(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setUploadError(data.error || 'فشل رفع الصورة');
      } else {
        setForm((p) => ({ ...p, thumbnail: data.url }));
      }
    } catch {
      setUploadError('فشل رفع الصورة، تأكد من اتصالك بالإنترنت');
    } finally {
      setUploadingThumbnail(false);
    }
  };

  const addListItem = (field: 'learnings' | 'prerequisites' | 'targetAudience') => {
    setForm((prev) => ({ ...prev, [field]: [...(prev[field] || []), ''] }));
  };

  const updateListItem = (field: 'learnings' | 'prerequisites' | 'targetAudience', index: number, value: string) => {
    setForm((prev) => {
      const arr = [...(prev[field] || [])];
      arr[index] = value;
      return { ...prev, [field]: arr };
    });
  };

  const removeListItem = (field: 'learnings' | 'prerequisites' | 'targetAudience', index: number) => {
    setForm((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((_, i) => i !== index),
    }));
  };

  const addCategory = (cat: string) => {
    if (!cat.trim()) return;
    setForm((prev) => ({
      ...prev,
      categories: [...prev.categories!, cat.trim()],
    }));
  };

  const removeCategory = (index: number) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories!.filter((_, i) => i !== index),
    }));
  };

  const addSection = () => {
    setForm((prev) => ({
      ...prev,
      curriculum: [
        ...prev.curriculum!,
        {
          _id: generateId(),
          title: '',
          order: (prev.curriculum?.length || 0) + 1,
          lessons: [],
        },
      ],
    }));
  };

  const updateSection = (index: number, field: string, value: unknown) => {
    setForm((prev) => {
      const sections = [...prev.curriculum!];
      sections[index] = { ...sections[index], [field]: value } as SectionForm;
      return { ...prev, curriculum: sections };
    });
  };

  const removeSection = (index: number) => {
    setForm((prev) => ({
      ...prev,
      curriculum: prev.curriculum!.filter((_, i) => i !== index),
    }));
  };

  const addLesson = (sectionIndex: number) => {
    setForm((prev) => {
      const sections = [...prev.curriculum!];
      const lessons = [...sections[sectionIndex].lessons];
      lessons.push({
        _id: generateId(),
        title: '',
        duration: '',
        isPreview: false,
        order: lessons.length + 1,
        videoUrl: '',
        resources: [],
        description: '',
        chapters: [],
      });
      sections[sectionIndex] = { ...sections[sectionIndex], lessons };
      return { ...prev, curriculum: sections };
    });
  };

  const updateLesson = (sectionIndex: number, lessonIndex: number, field: string, value: unknown) => {
    setForm((prev) => {
      const sections = [...prev.curriculum!];
      const lessons = [...sections[sectionIndex].lessons];
      lessons[lessonIndex] = { ...lessons[lessonIndex], [field]: value } as LessonForm;
      sections[sectionIndex] = { ...sections[sectionIndex], lessons };
      return { ...prev, curriculum: sections };
    });
  };

  const removeLesson = (sectionIndex: number, lessonIndex: number) => {
    setForm((prev) => {
      const sections = [...prev.curriculum!];
      sections[sectionIndex] = {
        ...sections[sectionIndex],
        lessons: sections[sectionIndex].lessons.filter((_, i) => i !== lessonIndex),
      };
      return { ...prev, curriculum: sections };
    });
  };

  const renderListEditor = (
    label: string,
    field: 'learnings' | 'prerequisites' | 'targetAudience',
    placeholder: string
  ) => (
    <div className="mb-4">
      <label className="block text-text-primary font-medium mb-1 text-sm">{label}</label>
      {(form[field] || []).map((item, i) => (
        <div key={i} className="flex gap-2 mb-2">
          <input
            type="text"
            value={item}
            onChange={(e) => updateListItem(field, i, e.target.value)}
            placeholder={placeholder}
            className="flex-1 p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={() => removeListItem(field, i)}
            className="p-2 text-error hover:bg-error/10 rounded-md transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => addListItem(field)}
        className="text-accent-text text-sm font-semibold flex items-center gap-1 hover:underline"
      >
        <Plus size={14} /> إضافة
      </button>
    </div>
  );

  if (mode === 'add' || mode === 'edit') {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-text-primary">
            {mode === 'add' ? 'إضافة دورة جديدة' : 'تعديل الدورة'}
          </h1>
          <Button variant="ghost" onClick={resetForm} icon={<X size={16} />}>
            رجوع
          </Button>
        </div>

        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-6 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">العنوان *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">الرابط (slug) *</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">النوع</label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value as 'course' | 'bundle' }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              >
                <option value="course">دورة</option>
                <option value="bundle">حزمة</option>
              </select>
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">السعر النهائي (جنيه) *</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                dir="ltr"
              />
              <p className="text-[11px] text-text-muted mt-1">
                هذا هو السعر اللي هيدفعه الطالب فعليًا (سواء فيه خصم أو لأ)
              </p>
            </div>

            <div className="md:col-span-2 border border-glass-white-15 rounded-[var(--radius-md)] p-3 bg-[var(--color-bg-secondary)]">
              <label className="flex items-center gap-2 cursor-pointer select-none mb-1">
                <input
                  type="checkbox"
                  checked={discountEnabled}
                  onChange={(e) => toggleDiscount(e.target.checked)}
                  className="w-4 h-4 accent-accent"
                />
                <span className="text-text-primary font-medium text-sm">تفعيل خصم على هذه الدورة</span>
              </label>

              {discountEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-text-primary font-medium mb-1 text-xs">السعر الأصلي (قبل الخصم)</label>
                    <input
                      type="number"
                      value={form.originalPrice ?? ''}
                      onChange={(e) => handleOriginalPriceChange(e.target.value)}
                      className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="block text-text-primary font-medium mb-1 text-xs">نسبة الخصم %</label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={discountPercent}
                      onChange={(e) => applyDiscountPercent(e.target.value)}
                      placeholder="مثال: 20"
                      className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                      dir="ltr"
                    />
                  </div>
                  {!!form.originalPrice && form.originalPrice > form.price && (
                    <p className="sm:col-span-2 text-xs text-success">
                      السعر الأصلي {form.originalPrice} ج.م ← بعد الخصم {form.price} ج.م
                      {' '}(وفر {Math.round(((form.originalPrice - form.price) / form.originalPrice) * 100)}٪)
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* السعر بالدولار — يظهر تلقائيًا للزوار من خارج مصر بدل السعر بالجنيه */}
            <div className="md:col-span-2 border border-glass-white-15 rounded-[var(--radius-md)] p-3 bg-[var(--color-bg-secondary)]">
              <p className="text-text-primary font-medium text-sm mb-1">السعر بالدولار (لغير المصريين)</p>
              <p className="text-[11px] text-text-muted mb-3">
                لو الزائر جاي من خارج مصر هيشوف السعر ده بدل الجنيه. السعر ده مستقل تمامًا عن سعر الجنيه
                (مش بيتحول تلقائيًا) — لو سبته فاضي، هيفضل الزائر من الخارج شايف السعر بالجنيه.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-text-primary font-medium mb-1 text-xs">السعر النهائي (دولار)</label>
                  <input
                    type="number"
                    value={form.priceUSD ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        priceUSD: e.target.value ? Number(e.target.value) : undefined,
                      }))
                    }
                    className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-text-primary font-medium mb-1 text-xs">
                    السعر الأصلي قبل الخصم (دولار) — اختياري
                  </label>
                  <input
                    type="number"
                    value={form.originalPriceUSD ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        originalPriceUSD: e.target.value ? Number(e.target.value) : undefined,
                      }))
                    }
                    className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                    dir="ltr"
                  />
                </div>
                {!!form.priceUSD && !!form.originalPriceUSD && form.originalPriceUSD > form.priceUSD && (
                  <p className="sm:col-span-2 text-xs text-success">
                    السعر الأصلي ${form.originalPriceUSD} ← بعد الخصم ${form.priceUSD}
                    {' '}(وفر {Math.round(((form.originalPriceUSD - form.priceUSD) / form.originalPriceUSD) * 100)}٪)
                  </p>
                )}
              </div>
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">المدة (مثال: 1h 57m)</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">الشارة</label>
              <select
                value={form.badge || ''}
                onChange={(e) => setForm((p) => ({ ...p, badge: (e.target.value || undefined) as Course['badge'] }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              >
                <option value="">بدون</option>
                <option value="new">جديد</option>
                <option value="popular">رائج</option>
                <option value="trending">متصاعد</option>
                <option value="sale">تخفيض</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-text-primary font-medium mb-1 text-sm">الصورة المصغرة</label>

              {form.thumbnail ? (
                <div className="relative w-full max-w-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.thumbnail}
                    alt="معاينة الصورة المصغرة"
                    className="w-full h-36 object-cover rounded-md border border-glass-white-15"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, thumbnail: '' }))}
                    className="absolute top-2 left-2 w-6 h-6 rounded-full bg-black/60 text-white text-xs flex items-center justify-center hover:bg-error transition-colors"
                    title="إزالة الصورة"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <label
                  className={cn(
                    'flex flex-col items-center justify-center gap-1 w-full max-w-xs h-36 rounded-md border-2 border-dashed border-glass-white-20 cursor-pointer bg-[var(--color-bg-secondary)] hover:border-accent hover:bg-glass-white-6 transition-colors text-center px-3',
                    uploadingThumbnail && 'opacity-60 pointer-events-none'
                  )}
                >
                  <ImageIcon size={22} className="text-text-muted" />
                  <span className="text-xs text-text-secondary">
                    {uploadingThumbnail ? 'جاري الرفع...' : 'اضغط لاختيار صورة أو اسحبها هنا'}
                  </span>
                  <span className="text-[10px] text-text-muted">JPG, PNG, WEBP — حتى 5 ميجابايت</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingThumbnail}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleThumbnailUpload(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}

              {uploadError && <p className="text-error text-xs mt-1">{uploadError}</p>}
            </div>

            <div className="md:col-span-2">
              <label className="block text-text-primary font-medium mb-1 text-sm">
                فيديو الدعاية (يشتغل تلقائيًا عند فتح صفحة الدورة)
              </label>
              <input
                type="text"
                value={form.promoVideoUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, promoVideoUrl: e.target.value }))}
                placeholder="الصق رابط يوتيوب/فيميو العادي (هيتحول تلقائيًا لصيغة قابلة للعرض)"
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                dir="ltr"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-text-primary font-medium mb-1 text-sm">الوصف</label>
            <p className="text-text-muted text-xs mb-1.5">
              اترك سطر فاضي بين كل فقرة وأخرى عشان الوصف يظهر متقسم ومرتب في صفحة الدورة
            </p>
            <textarea
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              rows={4}
              className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent resize-y"
            />
          </div>

          {/* Instructor */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">اسم المدرب</label>
              <input
                type="text"
                value={form.instructor?.name || ''}
                onChange={(e) => setForm((p) => ({ ...p, instructor: { ...p.instructor!, name: e.target.value } }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">لقب المدرب</label>
              <input
                type="text"
                value={form.instructor?.title || ''}
                onChange={(e) => setForm((p) => ({ ...p, instructor: { ...p.instructor!, title: e.target.value } }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-text-primary font-medium mb-1 text-sm">الصورة الرمزية</label>
              <input
                type="text"
                value={form.instructor?.avatar || ''}
                onChange={(e) => setForm((p) => ({ ...p, instructor: { ...p.instructor!, avatar: e.target.value } }))}
                className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                dir="ltr"
              />
            </div>
          </div>

          {/* Categories */}
          <div>
            <label className="block text-text-primary font-medium mb-1 text-sm">التصنيفات</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {(form.categories || []).map((cat, i) => (
                <span key={i} className="inline-flex items-center gap-1 px-2 py-1 bg-accent/10 text-accent-text rounded-md text-xs">
                  {cat}
                  <button type="button" onClick={() => removeCategory(i)} className="hover:text-error">
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="أدخل تصنيفاً..."
                id="category-input"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addCategory((e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).value = '';
                  }
                }}
                className="flex-1 p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
              />
              <Button
                variant="outline"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => {
                  const input = document.getElementById('category-input') as HTMLInputElement;
                  if (input) { addCategory(input.value); input.value = ''; }
                }}
              >
                إضافة
              </Button>
            </div>
          </div>

          {/* Lists */}
          {renderListEditor('ما ستتعلمه', 'learnings', 'مثال: اختيار القماش المناسب')}
          {renderListEditor('المتطلبات المسبقة', 'prerequisites', 'مثال: لا توجد متطلبات مسبقة')}
          {renderListEditor('الجمهور المستهدف', 'targetAudience', 'مثال: رواد الأعمال')}

          {/* Show Reviews */}
          <div className="flex items-center gap-3">
            <label className="text-text-primary font-medium text-sm">إظهار التقييمات</label>
            <input
              type="checkbox"
              checked={form.showReviews ?? true}
              onChange={(e) => setForm((p) => ({ ...p, showReviews: e.target.checked }))}
              className="w-5 h-5 accent-accent"
            />
          </div>

          {/* Curriculum */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-text-primary">المحتوى الدراسي (الأقسام والدروس)</h3>
              <Button variant="outline" size="sm" onClick={addSection} icon={<Plus size={14} />}>
                إضافة قسم
              </Button>
            </div>

            {(form.curriculum || []).length === 0 && (
              <p className="text-text-secondary text-sm">لا توجد أقسام بعد. أضف قسماً للبدء.</p>
            )}

            {form.curriculum?.map((section, si) => (
              <div key={section._id} className="mb-4 p-4 bg-bg-secondary rounded-[var(--radius-md)]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-text-primary">القسم {si + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeSection(si)}
                    className="text-error hover:bg-error/10 p-1 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="block text-text-secondary text-xs mb-1">عنوان القسم</label>
                    <input
                      type="text"
                      value={section.title}
                      onChange={(e) => updateSection(si, 'title', e.target.value)}
                      className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-text-secondary text-xs mb-1">الترتيب</label>
                    <input
                      type="number"
                      value={section.order}
                      onChange={(e) => updateSection(si, 'order', Number(e.target.value))}
                      className="w-full p-2 rounded-md bg-bg-secondary text-text-primary border border-glass-white-15 text-sm outline-none focus:border-accent"
                    />
                  </div>
                </div>

                {/* Lessons */}
                <div className="mr-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-text-secondary">الدروس</span>
                    <button
                      type="button"
                      onClick={() => addLesson(si)}
                      className="text-accent-text text-xs font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Plus size={12} /> إضافة درس
                    </button>
                  </div>
                  {section.lessons.map((lesson, li) => (
                    <div key={lesson._id} className="p-3 mb-2 bg-[var(--color-bg-secondary)] rounded-md border border-glass-white-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-text-secondary">الدرس {li + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeLesson(si, li)}
                          className="text-error/70 hover:text-error p-0.5 rounded transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div>
                          <label className="block text-text-secondary text-xs mb-0.5">العنوان</label>
                          <input
                            type="text"
                            value={lesson.title}
                            onChange={(e) => updateLesson(si, li, 'title', e.target.value)}
                            className="w-full p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                          />
                        </div>
                        <div>
                          <label className="block text-text-secondary text-xs mb-0.5">المدة</label>
                          <input
                            type="text"
                            value={lesson.duration}
                            onChange={(e) => updateLesson(si, li, 'duration', e.target.value)}
                            placeholder="مثال: 3:45"
                            className="w-full p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-text-secondary text-xs mb-0.5">رابط الفيديو</label>
                          <input
                            type="text"
                            value={lesson.videoUrl}
                            onChange={(e) => updateLesson(si, li, 'videoUrl', e.target.value)}
                            placeholder="رابط يوتيوب/فيميو العادي"
                            className="w-full p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                            dir="ltr"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-text-secondary text-xs mb-1">
                            ملفات وروابط تحميل (PDF، ملفات، روابط) تظهر تحت المحاضرة
                          </label>
                          <div className="space-y-1.5">
                            {(lesson.resources || []).map((res, ri) => (
                              <div key={ri} className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={res.title}
                                  onChange={(e) => {
                                    const next = [...(lesson.resources || [])];
                                    next[ri] = { ...next[ri], title: e.target.value };
                                    updateLesson(si, li, 'resources', next);
                                  }}
                                  placeholder="اسم الملف (مثال: ملخص المحاضرة PDF)"
                                  className="flex-1 p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                                />
                                <input
                                  type="text"
                                  value={res.url}
                                  onChange={(e) => {
                                    const next = [...(lesson.resources || [])];
                                    next[ri] = { ...next[ri], url: e.target.value };
                                    updateLesson(si, li, 'resources', next);
                                  }}
                                  placeholder="رابط الملف أو ارفع مباشرة"
                                  className="flex-1 p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                                  dir="ltr"
                                />
                                <label className="px-2.5 py-1.5 text-xs font-semibold text-accent-text border border-[var(--accent-line)] rounded cursor-pointer hover:bg-accent/10 whitespace-nowrap">
                                  {uploadingResourceKey === `${si}-${li}-${ri}` ? '...' : 'رفع PDF'}
                                  <input
                                    type="file"
                                    accept="application/pdf,image/*"
                                    className="hidden"
                                    disabled={uploadingResourceKey === `${si}-${li}-${ri}`}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) handleResourceFileUpload(si, li, ri, file);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = (lesson.resources || []).filter((_, i) => i !== ri);
                                    updateLesson(si, li, 'resources', next);
                                  }}
                                  className="px-2 text-error text-xs hover:bg-error/10 rounded"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...(lesson.resources || []), { title: '', url: '' }];
                                updateLesson(si, li, 'resources', next);
                              }}
                              className="text-xs font-semibold text-accent-text hover:underline"
                            >
                              + إضافة ملف/رابط
                            </button>
                            {uploadError && <p className="text-error text-xs mt-1">{uploadError}</p>}
                          </div>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-text-secondary text-xs mb-0.5">
                            نبذة عن الدرس (تظهر في تبويب «نبذة» تحت الفيديو)
                          </label>
                          <textarea
                            value={lesson.description || ''}
                            rows={3}
                            onChange={(e) => updateLesson(si, li, 'description', e.target.value)}
                            placeholder="ملخص قصير لما سيتعلمه الطالب في هذا الدرس…"
                            className="w-full p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent resize-y"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-text-secondary text-xs mb-1">
                            فصول الفيديو (نقاط زمنية يضغط عليها الطالب للانتقال مباشرة)
                          </label>
                          <div className="space-y-1.5">
                            {(lesson.chapters || []).map((ch, ci) => (
                              <div key={ci} className="flex gap-1.5">
                                <ChapterTimeInput
                                  value={ch.time}
                                  onCommit={(sec) => {
                                    const next = [...(lesson.chapters || [])];
                                    next[ci] = { ...next[ci], time: sec };
                                    updateLesson(si, li, 'chapters', next);
                                  }}
                                />
                                <input
                                  type="text"
                                  value={ch.title}
                                  onChange={(e) => {
                                    const next = [...(lesson.chapters || [])];
                                    next[ci] = { ...next[ci], title: e.target.value };
                                    updateLesson(si, li, 'chapters', next);
                                  }}
                                  placeholder="عنوان الفصل (مثال: مقدمة)"
                                  className="flex-1 p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = (lesson.chapters || []).filter((_, i) => i !== ci);
                                    updateLesson(si, li, 'chapters', next);
                                  }}
                                  className="px-2 text-error text-xs hover:bg-error/10 rounded"
                                  aria-label="حذف الفصل"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                const last = (lesson.chapters || [])[(lesson.chapters || []).length - 1];
                                const next = [...(lesson.chapters || []), { title: '', time: last ? last.time + 60 : 0 }];
                                updateLesson(si, li, 'chapters', next);
                              }}
                              className="text-xs font-semibold text-accent-text hover:underline"
                            >
                              + إضافة فصل
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="flex items-center gap-2 text-text-secondary text-xs">
                            <input
                              type="checkbox"
                              checked={lesson.isPreview}
                              onChange={(e) => updateLesson(si, li, 'isPreview', e.target.checked)}
                              className="accent-accent"
                            />
                            درس تجريبي
                          </label>
                        </div>
                        <div>
                          <label className="block text-text-secondary text-xs mb-0.5">الترتيب</label>
                          <input
                            type="number"
                            value={lesson.order}
                            onChange={(e) => updateLesson(si, li, 'order', Number(e.target.value))}
                            className="w-full p-1.5 rounded bg-bg-secondary text-text-primary border border-glass-white-15 text-xs outline-none focus:border-accent"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {saveError && <p className="text-error text-sm">{saveError}</p>}

          <div className="flex gap-3">
            <Button onClick={handleSave} loading={saving}>
              {saving ? 'جاري الحفظ...' : mode === 'add' ? 'إضافة الدورة' : 'حفظ التغييرات'}
            </Button>
            <Button variant="ghost" onClick={resetForm}>
              إلغاء
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-text-primary">إدارة الدورات</h1>
        <Button onClick={openAdd} icon={<Plus size={16} />}>
          إضافة دورة
        </Button>
      </div>

      {loading ? (
        <p className="text-text-secondary">جاري التحميل...</p>
      ) : courses.length === 0 ? (
        <div className="text-center py-12 bg-[var(--color-bg-secondary)] border border-glass-white-10 rounded-[var(--radius-lg)]">
          <BookOpen size={48} className="mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary mb-4">لا توجد دورات بعد</p>
          <Button onClick={openAdd} icon={<Plus size={16} />}>
            إضافة أول دورة
          </Button>
        </div>
      ) : (
        <TopScrollTable minWidth={760}>
        <div className="space-y-3">
          {courses.map((course) => (
            <div
              key={course._id}
              className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-lg rounded-[var(--radius-lg)] p-4 flex items-center justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-text-primary truncate">{course.title}</h3>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-text-secondary">
                  <span>{course.slug}</span>
                  <span className={`px-1.5 py-0.5 rounded ${course.type === 'bundle' ? 'bg-purple-500/10 text-purple-700 dark:text-purple-300' : 'bg-accent/10 text-accent-text'}`}>
                    {course.type === 'bundle' ? 'حزمة' : 'دورة'}
                  </span>
                  {course.studentCount > 0 && <span>{course.studentCount} طالب</span>}
                </div>
                <div className="mt-2">
                  <PriceDisplay price={course.price} originalPrice={course.originalPrice} size="sm" />
                  {!!course.priceUSD && (
                    <span className="text-[11px] text-text-muted mt-0.5">
                      خارج مصر: ${course.priceUSD}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleQuickDiscount(course)}
                  disabled={quickDiscountBusyId === course._id}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1.5 text-sm rounded-md transition-colors',
                    course.originalPrice && course.originalPrice > course.price
                      ? 'text-text-primary font-semibold hover:text-[#b91c1c] hover:bg-error/10'
                      : 'text-text-primary font-semibold hover:text-emerald-700 hover:bg-success/10'
                  )}
                  title={
                    course.originalPrice && course.originalPrice > course.price
                      ? 'إلغاء الخصم'
                      : 'تفعيل خصم سريع 20٪'
                  }
                >
                  <Percent size={14} />
                  {quickDiscountBusyId === course._id
                    ? '...'
                    : course.originalPrice && course.originalPrice > course.price
                      ? 'إلغاء الخصم'
                      : 'خصم سريع'}
                </button>
                <button
                  onClick={() => openEdit(course)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-accent-text bg-[var(--accent-soft)] border border-[var(--accent-line)] hover:bg-[var(--accent-soft-2)] rounded-md transition-colors"
                >
                  <Pencil size={14} />
                  تعديل
                </button>
                {deleteConfirm === course._id ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleDelete(course._id)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-[#b91c1c] text-white rounded-md hover:bg-[#991b1b] transition-colors inline-flex items-center gap-1"
                    >
                      <Trash2 size={12} />
                      تأكيد
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(null)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-text-primary hover:bg-glass-white-8 rounded-md transition-colors"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeleteConfirm(course._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-semibold text-[#b91c1c] dark:text-red-300 hover:bg-error/10 rounded-md transition-colors"
                  >
                    <Trash2 size={14} />
                    حذف
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        </TopScrollTable>
      )}
    </div>
  );
}