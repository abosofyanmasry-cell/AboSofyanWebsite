// ============================================================
// Paymob — Transaction Processed Callback (server-to-server)
// هذا هو المصدر الوحيد الموثوق لتأكيد الدفع: نتحقق من توقيع HMAC،
// ثم نطابق المبلغ مع الطلب المحفوظ عندنا، ثم نمنح الدورات (Idempotent).
// ضع الرابط https://<الدومين>/api/paymob/webhook في إعدادات الـ Integration
// (Transaction processed callback) من لوحة Paymob.
// ============================================================

import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { verifyPaymobHmac, type PaymobTransactionObj } from '@/lib/paymob';
import { PaymentOrder } from '@/models/PaymentOrder';
import { Enrollment } from '@/models/Enrollment';
import { DiscountCode } from '@/models/DiscountCode';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

interface OrderLean {
  _id: unknown;
  userId: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  fulfilled: boolean;
  amountCents: number;
  discountCodeId?: string;
  items: { courseId: string; courseSlug: string; courseTitle: string }[];
}

async function grantEnrollments(order: OrderLean) {
  for (const item of order.items) {
    // upsert → آمن لو وصل الـ callback أكثر من مرة أو كان الطالب مسجّلاً مسبقًا
    await Enrollment.updateOne(
      { userId: order.userId, courseId: item.courseId },
      {
        $setOnInsert: {
          courseSlug: item.courseSlug,
          courseTitle: item.courseTitle,
          grantedAt: new Date(),
        },
      },
      { upsert: true }
    );
  }
}

export async function POST(req: Request) {
  let body: { type?: string; obj?: PaymobTransactionObj };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid body' }, { status: 400 });
  }

  const obj = body?.obj;
  if (body?.type !== 'TRANSACTION' || !obj) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const hmac = new URL(req.url).searchParams.get('hmac');
  if (!verifyPaymobHmac(obj, hmac)) {
    console.warn('[paymob-webhook] invalid HMAC');
    return NextResponse.json({ ok: false, error: 'invalid signature' }, { status: 401 });
  }

  try {
    await connectToDatabase();

    const reference = obj.order?.merchant_order_id || '';
    const order = (await PaymentOrder.findOne(
      reference ? { reference } : { paymobOrderId: obj.order?.id }
    ).lean()) as unknown as OrderLean | null;

    if (!order) {
      // طلب لا نعرفه (مثلاً معاملة من نظام آخر على نفس الحساب) — نرد 200 حتى لا يعيد Paymob المحاولة
      console.warn('[paymob-webhook] order not found for reference:', reference);
      return NextResponse.json({ ok: true, ignored: true });
    }

    // استرجاع أو إلغاء بعد نجاح الدفع: نسجّل الحالة فقط (سحب الدورة قرار إداري)
    if (obj.is_refunded || obj.is_voided) {
      await PaymentOrder.updateOne({ _id: order._id }, { $set: { status: 'refunded' } });
      return NextResponse.json({ ok: true });
    }

    const isSuccess = obj.success === true && obj.pending !== true && obj.error_occured !== true;

    if (!isSuccess) {
      // لا نُنزّل طلبًا مدفوعًا إلى فاشل أبدًا
      if (!obj.pending) {
        await PaymentOrder.updateOne({ _id: order._id, status: 'pending' }, { $set: { status: 'failed' } });
      }
      return NextResponse.json({ ok: true });
    }

    // حماية: المبلغ والعملة لازم يطابقوا الطلب المحفوظ عندنا
    if (obj.amount_cents !== order.amountCents || obj.currency !== 'EGP') {
      console.error('[paymob-webhook] amount/currency mismatch', {
        reference,
        expected: order.amountCents,
        got: obj.amount_cents,
        currency: obj.currency,
      });
      return NextResponse.json({ ok: false, error: 'amount mismatch' }, { status: 400 });
    }

    // نحوّل الطلب إلى paid مرة واحدة فقط (الـ callback قد يصل أكثر من مرة)
    const claimed = await PaymentOrder.findOneAndUpdate(
      { _id: order._id, status: { $ne: 'paid' } },
      {
        $set: {
          status: 'paid',
          paidAt: new Date(),
          paymobTransactionId: obj.id,
          sourceType: obj.source_data?.type,
        },
      },
      { new: false }
    ).lean();

    if (claimed && order.discountCodeId) {
      await DiscountCode.findByIdAndUpdate(order.discountCodeId, { $inc: { usedCount: 1 } });
    }

    if (!order.fulfilled) {
      await grantEnrollments(order);
      await PaymentOrder.updateOne({ _id: order._id }, { $set: { fulfilled: true } });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[paymob-webhook] Error:', err);
    // 500 → Paymob يعيد المحاولة لاحقًا
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
