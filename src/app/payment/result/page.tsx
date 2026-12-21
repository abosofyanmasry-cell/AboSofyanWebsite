// ============================================================
// Payment Result — الصفحة التي يرجع إليها الطالب بعد الدفع من Paymob
// لا نعتمد على علامة النجاح في الرابط (يمكن تعديلها)، بل نقرأ حالة الطلب من قاعدة البيانات.
// ============================================================

import React from 'react';
import type { Metadata } from 'next';
import { PaymentResultClient } from '@/components/features/PaymentResultClient';

export const metadata: Metadata = {
  title: 'نتيجة الدفع',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default function PaymentResultPage({
  searchParams,
}: {
  searchParams: { merchant_order_id?: string; reference?: string };
}) {
  const reference = searchParams.merchant_order_id || searchParams.reference || '';

  return (
    <main className="section py-12">
      <div className="container max-w-xl">
        <PaymentResultClient reference={reference} />
      </div>
    </main>
  );
}
