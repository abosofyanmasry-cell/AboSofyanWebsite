'use client';

// ============================================================
// Admin Maintenance — إيقاف الموقع مؤقتًا وعرض رسالة فقط
// الغرض: تقليل ضغط الـ CPU على Vercel. أثناء الإيقاف يرى الزوار شاشة الرسالة
// (صفحة ثابتة من الكاش) ولا تُنفَّذ أي صفحة أخرى ولا استعلامات قاعدة بيانات.
// لوحة المدير تبقى شغّالة دائمًا.
// ============================================================

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, Power, Wrench } from 'lucide-react';
import {
  clearMaintenancePreview,
  getMaintenanceSettings,
  grantMaintenancePreview,
  setMaintenance,
  type MaintenanceDTO,
} from '@/actions/admin-maintenance';
import { useToast } from '@/components/ui';
import { cn } from '@/lib/utils';

export default function AdminMaintenancePage() {
  const { toast } = useToast();
  const [state, setState] = useState<MaintenanceDTO | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getMaintenanceSettings();
    setLoading(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    setState(res.data);
    setMessage(res.data.message);
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (enabled: boolean) => {
    setSaving(true);
    const res = await setMaintenance({ enabled, message });
    setSaving(false);
    if (!res.success) {
      toast(res.error, 'error');
      return;
    }
    toast(enabled ? 'تم إيقاف الموقع — يظهر الآن شاشة الرسالة للزوار' : 'تم تشغيل الموقع مرة أخرى', 'success');
    load();
  };

  const togglePreview = async () => {
    if (state?.previewActive) {
      await clearMaintenancePreview();
      toast('تم إيقاف معاينة الموقع — سترى شاشة الصيانة مثل الزوار', 'success');
      load();
    } else {
      await grantMaintenancePreview();
      load();
      window.open('/', '_blank');
    }
  };

  if (loading && !state) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-muted">
        <Loader2 size={16} className="animate-spin" /> جارٍ التحميل...
      </div>
    );
  }

  const on = !!state?.enabled;

  return (
    <div className="max-w-3xl space-y-4">
      <header>
        <div className="mb-1 flex items-center gap-2">
          <Wrench size={22} className="text-accent" />
          <h1 className="text-2xl font-bold text-text-primary">إيقاف الموقع (وضع الصيانة)</h1>
        </div>
        <p className="text-sm text-text-secondary">
          عند التفعيل يرى كل الزوار شاشة فيها رسالتك فقط، ولا يُحمَّل أي جزء آخر من الموقع — فيقل ضغط الـ CPU على Vercel. لوحة المدير
          تعمل كالمعتاد، وطلبات الدفع (Paymob) لا تتأثر.
        </p>
      </header>

      <section
        className={cn(
          'flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border p-4',
          on ? 'border-error/40 bg-error/5' : 'border-success/40 bg-success/5'
        )}
      >
        <div className="flex items-center gap-3">
          <span className={cn('inline-flex h-3 w-3 rounded-full', on ? 'bg-error animate-pulse' : 'bg-success')} />
          <div>
            <p className="text-sm font-bold text-text-primary">{on ? 'الموقع موقوف حاليًا' : 'الموقع يعمل بشكل طبيعي'}</p>
            {state?.updatedAt && (
              <p className="text-xs text-text-muted">آخر تغيير: {new Date(state.updatedAt).toLocaleString('ar-EG')}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => save(!on)}
          disabled={saving}
          className={cn(
            'inline-flex h-10 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50',
            on ? 'bg-success' : 'bg-error'
          )}
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Power size={15} />}
          {on ? 'تشغيل الموقع' : 'إيقاف الموقع'}
        </button>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-4">
        <label htmlFor="maintenance-message" className="mb-2 block text-sm font-bold text-text-primary">
          الرسالة التي تظهر للزوار
        </label>
        <textarea
          id="maintenance-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          maxLength={2000}
          placeholder={state?.defaultMessage}
          className="w-full rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-default)] p-3 text-base leading-relaxed text-text-primary focus:border-accent focus:outline-none sm:text-sm"
        />
        <div className="mt-1 flex justify-between text-[11px] text-text-muted">
          <span>نص عادي فقط (الأسطر الجديدة تُحفظ). لو تركتها فارغة تظهر الرسالة الافتراضية.</span>
          <span>{message.length}/2000</span>
        </div>

        <div className="mt-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-4 text-center">
          <p className="mb-2 text-[11px] text-text-muted">معاينة</p>
          <p className="whitespace-pre-wrap break-words text-sm font-semibold leading-loose text-text-primary">
            {message.trim() || state?.defaultMessage}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => save(on)}
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-accent px-6 text-sm font-semibold text-accent-text transition-colors hover:bg-accent/10 disabled:opacity-50"
          >
            {saving ? <Loader2 size={15} className="animate-spin" /> : null} حفظ الرسالة
          </button>
          {on && (
            <button
              type="button"
              onClick={togglePreview}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-glass-white-15 px-5 text-sm font-semibold text-text-secondary transition-colors hover:bg-glass-white-6"
            >
              <ExternalLink size={15} />
              {state?.previewActive ? 'إيقاف معاينة الموقع' : 'معاينة الموقع الحقيقي (لي أنا فقط)'}
            </button>
          )}
        </div>
        {on && state?.previewActive && (
          <p className="mt-2 text-xs text-text-muted">
            المعاينة مفعّلة في متصفحك فقط لمدة 6 ساعات؛ الزوار الآخرون يرون شاشة الصيانة.
          </p>
        )}
      </section>

      <p className="text-xs text-text-muted">
        ملاحظة: قد يستغرق ظهور التغيير حتى 15–60 ثانية عند بعض الزوار بسبب الكاش. للعودة للموقع بعد الإيقاف اضغط «تشغيل الموقع».
      </p>
    </div>
  );
}
