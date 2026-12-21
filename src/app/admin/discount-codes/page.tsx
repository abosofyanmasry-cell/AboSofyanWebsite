'use client';

import { useState, useEffect } from 'react';
import {
  getDiscountCodesFromDB,
  createDiscountCode,
  updateDiscountCode,
  deleteDiscountCode,
  type DiscountCodeInput,
  type DiscountCodeType,
} from '@/actions/discount-codes';
import { Button } from '@/components/ui';
import { Plus, Pencil, Trash2, X, Loader2, Tag, Layers, Replace } from 'lucide-react';

type FormMode = 'idle' | 'add' | 'edit';

const emptyForm: DiscountCodeInput = {
  code: '',
  type: 'percentage',
  value: 0,
  stackWithCourseDiscount: true,
  isActive: true,
  expiresAt: null,
  maxUses: null,
};

export default function AdminDiscountCodesPage() {
  const [codes, setCodes] = useState<DiscountCodeType[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<FormMode>('idle');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DiscountCodeInput>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    getDiscountCodesFromDB().then((data) => {
      setCodes(data);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const startAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setMode('add');
    setError('');
  };

  const startEdit = (dc: DiscountCodeType) => {
    setForm({
      code: dc.code,
      type: dc.type,
      value: dc.value,
      stackWithCourseDiscount: dc.stackWithCourseDiscount,
      isActive: dc.isActive,
      expiresAt: dc.expiresAt ? dc.expiresAt.slice(0, 10) : null,
      maxUses: dc.maxUses,
    });
    setEditingId(dc._id);
    setMode('edit');
    setError('');
  };

  const cancel = () => {
    setMode('idle');
    setEditingId(null);
    setError('');
  };

  const handleSave = async () => {
    if (!form.code.trim()) {
      setError('كود الخصم مطلوب');
      return;
    }
    if (!form.value || form.value <= 0) {
      setError('قيمة الخصم يجب أن تكون أكبر من صفر');
      return;
    }
    if (form.type === 'percentage' && form.value > 100) {
      setError('نسبة الخصم لا يمكن أن تتجاوز 100%');
      return;
    }

    setSaving(true);
    setError('');

    const result =
      mode === 'edit' && editingId
        ? await updateDiscountCode(editingId, form)
        : await createDiscountCode(form);

    setSaving(false);
    if (result.success) {
      cancel();
      load();
    } else {
      setError(result.error || 'حدث خطأ أثناء الحفظ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف كود الخصم ده؟')) return;
    const result = await deleteDiscountCode(id);
    if (result.success) load();
    else alert(result.error || 'حدث خطأ أثناء الحذف');
  };

  const toggleActive = async (dc: DiscountCodeType) => {
    setBusyId(dc._id);
    const result = await updateDiscountCode(dc._id, { isActive: !dc.isActive });
    setBusyId(null);
    if (result.success) load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">أكواد الخصم</h1>
          <p className="text-text-secondary text-sm">
            أنشئ أكواد خصم بنسبة مئوية أو بمبلغ ثابت، وحدد هل تعمل فوق خصم الدورة الحالي أم تلغيه وتحل محله.
          </p>
        </div>
        {mode === 'idle' && (
          <Button onClick={startAdd} icon={<Plus size={16} />}>
            إضافة كود جديد
          </Button>
        )}
      </div>

      {mode !== 'idle' && (
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-text-primary">
              {mode === 'edit' ? 'تعديل الكود' : 'كود خصم جديد'}
            </h2>
            <button onClick={cancel} className="text-text-muted hover:text-text-primary">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-[var(--radius-md)] bg-error/10 text-error text-sm">{error}</div>
          )}

          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">الكود</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="مثال: RAMADAN25"
                dir="ltr"
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm text-left"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">نوع الخصم</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as DiscountCodeInput['type'] })}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              >
                <option value="percentage">نسبة مئوية (%)</option>
                <option value="fixed">مبلغ ثابت (جنيه)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">
                {form.type === 'percentage' ? 'نسبة الخصم (%)' : 'قيمة الخصم (جنيه)'}
              </label>
              <input
                type="number"
                min={0}
                max={form.type === 'percentage' ? 100 : undefined}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: Number(e.target.value) || 0 })}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">
                الحد الأقصى للاستخدام (اختياري)
              </label>
              <input
                type="number"
                min={0}
                value={form.maxUses ?? ''}
                onChange={(e) =>
                  setForm({ ...form, maxUses: e.target.value ? Number(e.target.value) : null })
                }
                placeholder="بدون حد"
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">
                تاريخ انتهاء الصلاحية (اختياري)
              </label>
              <input
                type="date"
                value={form.expiresAt ?? ''}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value || null })}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>
          </div>

          {/* إعداد التراكب مع خصم الدورة — هذا هو جوهر الميزة المطلوبة */}
          <div className="mb-4 p-4 rounded-[var(--radius-md)] bg-bg-secondary border border-glass-white-10">
            <p className="text-sm font-medium text-text-primary mb-3">
              لو الدورة عليها خصم أصلاً (originalPrice أعلى من price)، الكود يعمل إزاي؟
            </p>
            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="stackMode"
                  checked={form.stackWithCourseDiscount === true}
                  onChange={() => setForm({ ...form, stackWithCourseDiscount: true })}
                  className="mt-1"
                />
                <span className="text-sm text-text-secondary">
                  <span className="text-text-primary font-medium">يتراكم فوق خصم الدورة</span> — يُطبَّق الكود
                  على السعر بعد خصم الدورة (خصم إضافي فوق الموجود).
                </span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name="stackMode"
                  checked={form.stackWithCourseDiscount === false}
                  onChange={() => setForm({ ...form, stackWithCourseDiscount: false })}
                  className="mt-1"
                />
                <span className="text-sm text-text-secondary">
                  <span className="text-text-primary font-medium">يلغي خصم الدورة ويحل محله</span> — يتجاهل خصم
                  الدورة الحالي، ويُطبَّق الكود على السعر الأصلي بدلاً منه.
                </span>
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2 mb-4 text-sm text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive ?? true}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            الكود مُفعّل (يمكن استخدامه الآن)
          </label>

          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={saving}
              icon={saving ? <Loader2 size={16} className="animate-spin" /> : undefined}
            >
              {saving ? 'جاري الحفظ...' : 'حفظ'}
            </Button>
            <Button variant="outline" onClick={cancel}>
              إلغاء
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-accent" size={28} />
        </div>
      ) : codes.length === 0 ? (
        <p className="text-text-muted text-sm">لا توجد أكواد خصم حاليًا.</p>
      ) : (
        <div className="grid gap-4">
          {codes.map((dc) => {
            const expired = dc.expiresAt ? new Date(dc.expiresAt).getTime() < Date.now() : false;
            const exhausted = !!dc.maxUses && dc.usedCount >= dc.maxUses;
            return (
              <div
                key={dc._id}
                className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-5 flex items-start justify-between gap-4 flex-wrap"
              >
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 font-mono font-bold text-text-primary bg-glass-white-6 px-2 py-0.5 rounded"
                    >
                      <Tag size={13} className="text-accent" />
                      {dc.code}
                    </span>
                    {!dc.isActive && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-error/10 text-error">
                        موقوف
                      </span>
                    )}
                    {expired && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-error/10 text-error">
                        منتهي الصلاحية
                      </span>
                    )}
                    {exhausted && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-error/10 text-error">
                        وصل للحد الأقصى
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent-text">
                      {dc.stackWithCourseDiscount ? (
                        <>
                          <Layers size={10} /> يتراكم مع خصم الدورة
                        </>
                      ) : (
                        <>
                          <Replace size={10} /> يلغي خصم الدورة
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-text-secondary text-sm mb-1">
                    {dc.type === 'percentage' ? `خصم ${dc.value}%` : `خصم ${dc.value} ج.م`}
                  </p>
                  <p className="text-text-muted text-xs">
                    استُخدم {dc.usedCount} مرة
                    {dc.maxUses ? ` من أصل ${dc.maxUses}` : ''}
                    {dc.expiresAt ? ` • ينتهي في ${new Date(dc.expiresAt).toLocaleDateString('ar-EG')}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleActive(dc)}
                    disabled={busyId === dc._id}
                  >
                    {dc.isActive ? 'إيقاف' : 'تفعيل'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => startEdit(dc)} icon={<Pencil size={14} />}>
                    تعديل
                  </Button>
                  <button
                    onClick={() => handleDelete(dc._id)}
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
