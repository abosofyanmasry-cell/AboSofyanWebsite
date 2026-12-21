'use client';

import { useState, useEffect } from 'react';
import {
  getConsultationPlansFromDB,
  createConsultationPlan,
  updateConsultationPlan,
  deleteConsultationPlan,
  type ConsultationPlanInput,
} from '@/actions/consultation-plans';
import { Button } from '@/components/ui';
import { Plus, Pencil, Trash2, X, Loader2, Star } from 'lucide-react';
import type { ConsultationPlan } from '@/types';

type FormMode = 'idle' | 'add' | 'edit';

const emptyForm: ConsultationPlanInput = {
  title: '',
  duration: '',
  type: 'online',
  price: 0,
  description: '',
  idealFor: [],
  features: [],
  isPopular: false,
};

function ListField({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-text-secondary mb-1.5">{label}</label>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex gap-2">
            <input
              type="text"
              value={item}
              onChange={(e) => {
                const next = [...items];
                next[i] = e.target.value;
                onChange(next);
              }}
              className="flex-1 p-2.5 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              className="w-9 h-9 shrink-0 flex items-center justify-center rounded-[var(--radius-md)] text-error hover:bg-error/10"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => onChange([...items, ''])} icon={<Plus size={14} />}>
          إضافة سطر
        </Button>
      </div>
    </div>
  );
}

export default function AdminConsultationsPage() {
  const [plans, setPlans] = useState<ConsultationPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<FormMode>('idle');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ConsultationPlanInput>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    getConsultationPlansFromDB().then((data) => {
      setPlans(data);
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

  const startEdit = (plan: ConsultationPlan) => {
    setForm({
      title: plan.title,
      duration: plan.duration,
      type: plan.type,
      price: plan.price,
      description: plan.description,
      idealFor: plan.idealFor,
      features: plan.features,
      isPopular: plan.isPopular,
    });
    setEditingId(plan._id);
    setMode('edit');
    setError('');
  };

  const cancel = () => {
    setMode('idle');
    setEditingId(null);
    setError('');
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      setError('العنوان مطلوب');
      return;
    }
    setSaving(true);
    setError('');

    const cleaned: ConsultationPlanInput = {
      ...form,
      idealFor: form.idealFor.map((s) => s.trim()).filter(Boolean),
      features: form.features.map((s) => s.trim()).filter(Boolean),
    };

    const result =
      mode === 'edit' && editingId
        ? await updateConsultationPlan(editingId, cleaned)
        : await createConsultationPlan(cleaned);

    setSaving(false);
    if (result.success) {
      cancel();
      load();
    } else {
      setError(result.error || 'حدث خطأ أثناء الحفظ');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه الباقة؟')) return;
    const result = await deleteConsultationPlan(id);
    if (result.success) load();
    else alert(result.error || 'حدث خطأ أثناء الحذف');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">باقات الاستشارات</h1>
          <p className="text-text-secondary text-sm">
            تحكم في باقات الاستشارات الظاهرة في صفحة الاستشارات، وأسعارها، ومحتواها.
          </p>
        </div>
        {mode === 'idle' && (
          <Button onClick={startAdd} icon={<Plus size={16} />}>
            إضافة باقة جديدة
          </Button>
        )}
      </div>

      {mode !== 'idle' && (
        <div className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-text-primary">
              {mode === 'edit' ? 'تعديل الباقة' : 'باقة جديدة'}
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
              <label className="block text-sm font-medium text-text-secondary mb-1.5">العنوان</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">المدة</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="مثال: 60 دقيقة"
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">النوع</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as ConsultationPlanInput['type'] })}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              >
                <option value="online">أونلاين</option>
                <option value="offline">أوفلاين</option>
                <option value="full">تنفيذية كاملة</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">السعر (جنيه)</label>
              <input
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })}
                className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-text-secondary mb-1.5">الوصف</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 text-sm"
            />
          </div>

          <ListField label="مناسبة لـ" items={form.idealFor} onChange={(v) => setForm({ ...form, idealFor: v })} />
          <ListField label="مميزات الباقة" items={form.features} onChange={(v) => setForm({ ...form, features: v })} />

          <label className="flex items-center gap-2 mb-4 text-sm text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPopular || false}
              onChange={(e) => setForm({ ...form, isPopular: e.target.checked })}
            />
            الأكثر طلباً (تظهر عليها شارة مميزة)
          </label>

          <div className="flex gap-3">
            <Button onClick={handleSave} disabled={saving} icon={saving ? <Loader2 size={16} className="animate-spin" /> : undefined}>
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
      ) : plans.length === 0 ? (
        <p className="text-text-muted text-sm">لا توجد باقات حاليًا.</p>
      ) : (
        <div className="grid gap-4">
          {plans.map((plan) => (
            <div
              key={plan._id}
              className="bg-[var(--color-bg-secondary)] border border-glass-white-10 backdrop-blur-xl rounded-[var(--radius-lg)] p-5 flex items-start justify-between gap-4 flex-wrap"
            >
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-text-primary">{plan.title}</h3>
                  {plan.isPopular && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent-text">
                      <Star size={10} /> الأكثر طلباً
                    </span>
                  )}
                </div>
                <p className="text-text-secondary text-sm mb-1">{plan.description}</p>
                <p className="text-text-muted text-xs">{plan.duration}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-lg font-bold text-accent">{plan.price} ج.م</span>
                <Button variant="outline" size="sm" onClick={() => startEdit(plan)} icon={<Pencil size={14} />}>
                  تعديل
                </Button>
                <button
                  onClick={() => handleDelete(plan._id)}
                  className="w-9 h-9 flex items-center justify-center rounded-[var(--radius-md)] text-error hover:bg-error/10"
                  aria-label="حذف"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
