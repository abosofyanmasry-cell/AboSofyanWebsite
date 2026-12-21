'use client';

// ============================================================
// PaymentResultClient — يتابع حالة الطلب حتى يصل تأكيد الدفع من Paymob
// (الـ webhook قد يتأخر عدة ثوانٍ بعد رجوع الطالب للموقع).
// ============================================================

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getPaymentOrderStatus, type PaymentOrderStatusResult } from '@/actions/payments';
import { formatPrice } from '@/lib/utils';

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 15; // ~45 ثانية

export function PaymentResultClient({ reference }: { reference: string }) {
  const [result, setResult] = useState<PaymentOrderStatusResult | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    let polls = 0;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      const r = await getPaymentOrderStatus(reference);
      if (cancelled) return;
      setResult(r);
      polls += 1;

      const settled = r.found && (r.status === 'failed' || (r.status === 'paid' && r.fulfilled));
      if (settled) return;
      if (!r.found || polls >= MAX_POLLS) {
        setTimedOut(true);
        return;
      }
      timer = setTimeout(tick, POLL_INTERVAL_MS);
    };

    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reference]);

  const isPaid = result?.found && result.status === 'paid' && result.fulfilled;
  const isFailed = result?.found && result.status === 'failed';

  if (!reference || (result && !result.found)) {
    return (
      <div className="text-center py-12">
        <AlertCircle size={44} className="mx-auto text-error mb-4" />
        <h1 className="text-2xl font-bold text-text-primary mb-2">تعذر العثور على الطلب</h1>
        <p className="text-text-secondary mb-8">
          لو تم خصم المبلغ من محفظتك، تواصل معنا عبر واتساب مع إرسال لقطة شاشة لإيصال الدفع.
        </p>
        <Link href="/courses">
          <Button variant="primary">العودة إلى الدورات</Button>
        </Link>
      </div>
    );
  }

  if (isPaid) {
    return (
      <div className="text-center py-12">
        <CheckCircle2 size={52} className="mx-auto text-success mb-4" />
        <h1 className="text-2xl font-bold text-text-primary mb-2">تم الدفع بنجاح 🎉</h1>
        <p className="text-text-secondary mb-2">تم تفعيل دوراتك ويمكنك البدء في التعلم الآن.</p>
        {typeof result?.amount === 'number' && (
          <p className="text-sm text-text-muted mb-6">المبلغ المدفوع: {formatPrice(result.amount, 'EGP')}</p>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/dashboard">
            <Button variant="primary" size="lg">
              الذهاب إلى لوحتي
            </Button>
          </Link>
          {result?.courses?.[0] && (
            <Link href={`/courses/${result.courses[0].slug}`}>
              <Button variant="outline" size="lg">
                فتح الدورة
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (isFailed) {
    return (
      <div className="text-center py-12">
        <AlertCircle size={52} className="mx-auto text-error mb-4" />
        <h1 className="text-2xl font-bold text-text-primary mb-2">لم تكتمل عملية الدفع</h1>
        <p className="text-text-secondary mb-8">
          لم يتم خصم أي مبلغ، أو تم رفض العملية من المحفظة. يمكنك المحاولة مرة أخرى أو الطلب عبر واتساب.
        </p>
        <Link href="/courses">
          <Button variant="primary" size="lg">
            العودة إلى الدورات
          </Button>
        </Link>
      </div>
    );
  }

  if (timedOut) {
    return (
      <div className="text-center py-12">
        <Loader2 size={44} className="mx-auto text-accent mb-4" />
        <h1 className="text-2xl font-bold text-text-primary mb-2">جارٍ تأكيد الدفع</h1>
        <p className="text-text-secondary mb-8">
          لم يصلنا تأكيد الدفع بعد. لو تم خصم المبلغ فسيتم تفعيل دوراتك تلقائيًا خلال دقائق، وإن تأخر الأمر تواصل
          معنا عبر واتساب مع إرسال لقطة شاشة للإيصال.
        </p>
        <Link href="/dashboard">
          <Button variant="outline">الذهاب إلى لوحتي</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="text-center py-12">
      <Loader2 size={44} className="mx-auto text-accent mb-4 animate-spin" />
      <h1 className="text-2xl font-bold text-text-primary mb-2">جارٍ تأكيد الدفع...</h1>
      <p className="text-text-secondary">من فضلك لا تغلق هذه الصفحة، قد يستغرق الأمر عدة ثوانٍ.</p>
    </div>
  );
}
