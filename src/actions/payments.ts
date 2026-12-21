'use server';

// ============================================================
// Payments (Paymob — المحافظ الإلكترونية: فودافون كاش / اتصالات كاش / أورنج / WE)
// كل الأسعار تُعاد قراءتها من قاعدة البيانات هنا — لا نثق بالأسعار القادمة من المتصفح.
// ============================================================

import crypto from 'crypto';
import mongoose from 'mongoose';
import { auth } from '@/lib/auth';
import { connectToDatabase } from '@/lib/mongodb';
import { SITE_URL } from '@/lib/constants';
import { createWalletIntention, isPaymobConfigured } from '@/lib/paymob';
import { applyDiscountCode } from '@/actions/discount-codes';
import { getSiteContent } from '@/actions/site-content';
import { getVisitorCurrency } from '@/lib/currency';
import {
  applyPercentToPricing,
  isPromoLiveAt,
  normalizePromoPercent,
  promoIncludesCourse,
} from '@/lib/promo-pricing';
import { Course } from '@/models/Course';
import { Enrollment } from '@/models/Enrollment';
import { User } from '@/models/User';
import { PaymentOrder } from '@/models/PaymentOrder';

export interface StartWalletCheckoutResult {
  success: boolean;
  error?: string;
  checkoutUrl?: string;
}

/** يبدأ عملية دفع بالمحفظة الإلكترونية للدورة (أو الدورات) المطلوبة ويرجع رابط صفحة الدفع الآمنة من Paymob. */
export async function startWalletCheckout(input: {
  courseIds: string[];
  discountCode?: string;
}): Promise<StartWalletCheckoutResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  const userId = session.user.id;

  if (!isPaymobConfigured()) {
    return { success: false, error: 'الدفع الإلكتروني غير متاح حاليًا، يمكنك الطلب عبر واتساب' };
  }

  const courseIds = Array.from(new Set((input.courseIds || []).map(String))).filter((id) =>
    mongoose.isValidObjectId(id)
  );
  if (courseIds.length === 0) return { success: false, error: 'لم يتم اختيار دورة' };

  try {
    await connectToDatabase();

    const [courses, user, existing] = await Promise.all([
      Course.find({ _id: { $in: courseIds } })
        .select('title slug price originalPrice')
        .lean() as unknown as Promise<
        { _id: unknown; title: string; slug: string; price: number; originalPrice?: number }[]
      >,
      User.findById(userId).select('name email phone').lean() as unknown as Promise<{
        name: string;
        email: string;
        phone?: string;
      } | null>,
      Enrollment.find({ userId, courseId: { $in: courseIds } })
        .select('courseId')
        .lean() as unknown as Promise<{ courseId: string }[]>,
    ]);

    if (!user) return { success: false, error: 'تعذر العثور على حسابك' };
    if (courses.length === 0) return { success: false, error: 'الدورات المطلوبة غير متاحة' };

    const enrolledIds = new Set(existing.map((e) => e.courseId));
    const unpaid = courses.filter((c) => !enrolledIds.has(String(c._id)));
    if (unpaid.length === 0) return { success: false, error: 'أنت مسجّل بالفعل في هذه الدورات' };

    // الخصم الموسمي: يُحسب هنا على الخادم من إعدادات الموقع ووقت الخادم — لا نثق بالسعر القادم من المتصفح
    const { promo } = await getSiteContent();
    // الزائر غير المصري (USD) لا يحصل على الخصم الموسمي إطلاقًا
    const promoLive = isPromoLiveAt(promo, Date.now()) && (await getVisitorCurrency()) !== 'USD';
    const promoPercent = normalizePromoPercent(promo?.discountPercent);
    const payable = unpaid.map((c) =>
      promoLive && promoIncludesCourse(promo, String(c._id)) && c.price > 0
        ? applyPercentToPricing(c, promoPercent)
        : c
    );

    if (payable.some((c) => !(c.price > 0))) {
      return { success: false, error: 'تعذر حساب سعر إحدى الدورات، تواصل معنا عبر واتساب' };
    }

    // السعر بالجنيه من قاعدة البيانات (المحافظ الإلكترونية بالجنيه المصري فقط)
    const pricingItems = payable.map((c) => ({
      price: c.price,
      originalPrice: c.originalPrice && c.originalPrice > c.price ? c.originalPrice : c.price,
      quantity: 1,
    }));
    const subtotal = payable.reduce((sum, c) => sum + c.price, 0);

    let amount = subtotal;
    let discountAmount = 0;
    let discountCodeId: string | undefined;
    let discountCode: string | undefined;

    if (input.discountCode && input.discountCode.trim()) {
      const result = await applyDiscountCode(input.discountCode, pricingItems);
      if (!result.success || result.finalTotal === undefined || !result.codeId) {
        return { success: false, error: result.error || 'كود الخصم غير صالح' };
      }
      amount = result.finalTotal;
      discountAmount = result.discountAmount ?? 0;
      discountCodeId = result.codeId;
      discountCode = input.discountCode.trim().toUpperCase();
    }

    const amountCents = Math.round(amount * 100);
    if (amountCents <= 0) {
      return { success: false, error: 'إجمالي الطلب صفر — تواصل معنا لتفعيل الدورة' };
    }

    const reference = `AB-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`.toUpperCase();

    const order = await PaymentOrder.create({
      userId,
      reference,
      items: payable.map((c) => ({
        courseId: String(c._id),
        courseSlug: c.slug,
        courseTitle: c.title,
        price: c.price,
      })),
      subtotal,
      discountCodeId,
      discountCode,
      discountAmount,
      amount,
      amountCents,
      currency: 'EGP',
      status: 'pending',
    });

    const nameParts = (user.name || '').trim().split(/\s+/);
    const firstName = nameParts[0] || 'NA';
    const lastName = nameParts.slice(1).join(' ') || 'NA';

    try {
      // نوزّع الخصم على البنود حتى يطابق مجموع البنود الإجمالي المرسل لـ Paymob
      const itemsForPaymob = payable.map((c) => ({ name: c.title, amountCents: Math.round(c.price * 100), quantity: 1 }));
      const itemsTotal = itemsForPaymob.reduce((s, i) => s + i.amountCents, 0);
      const adjustedItems =
        itemsTotal === amountCents
          ? itemsForPaymob
          : [{ name: payable.length === 1 ? payable[0].title : `طلب ${reference}`, amountCents, quantity: 1 }];

      const intention = await createWalletIntention({
        amountCents,
        reference,
        items: adjustedItems,
        billing: { firstName, lastName, email: user.email, phone: user.phone || '' },
        redirectionUrl: `${SITE_URL}/payment/result`,
      });

      await PaymentOrder.updateOne(
        { _id: order._id },
        { $set: { paymobIntentionId: intention.intentionId, paymobOrderId: intention.paymobOrderId } }
      );

      return { success: true, checkoutUrl: intention.checkoutUrl };
    } catch (err) {
      console.error('[startWalletCheckout] Paymob error:', err);
      await PaymentOrder.updateOne({ _id: order._id }, { $set: { status: 'failed' } });
      return { success: false, error: 'تعذر بدء عملية الدفع الآن، حاول مرة أخرى أو اطلب عبر واتساب' };
    }
  } catch (err) {
    console.error('[startWalletCheckout] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء بدء عملية الدفع' };
  }
}

export interface PaymentOrderStatusResult {
  found: boolean;
  status?: 'pending' | 'paid' | 'failed' | 'refunded';
  fulfilled?: boolean;
  amount?: number;
  courses?: { title: string; slug: string }[];
}

/** حالة طلب دفع تخص المستخدم الحالي فقط — تُستخدم في صفحة النتيجة (الحالة الحقيقية تأتي من الـ webhook وليس من رابط الرجوع). */
export async function getPaymentOrderStatus(reference: string): Promise<PaymentOrderStatusResult> {
  const session = await auth();
  if (!session?.user?.id || !reference) return { found: false };

  try {
    await connectToDatabase();
    const order = (await PaymentOrder.findOne({ reference: String(reference), userId: session.user.id })
      .select('status fulfilled amount items')
      .lean()) as unknown as {
      status: 'pending' | 'paid' | 'failed' | 'refunded';
      fulfilled: boolean;
      amount: number;
      items: { courseTitle: string; courseSlug: string }[];
    } | null;

    if (!order) return { found: false };
    return {
      found: true,
      status: order.status,
      fulfilled: order.fulfilled,
      amount: order.amount,
      courses: order.items.map((i) => ({ title: i.courseTitle, slug: i.courseSlug })),
    };
  } catch {
    return { found: false };
  }
}


/** تسجيل الطالب مباشرة في دورة مجانية (السعر يُقرأ من قاعدة البيانات ولا نثق بالمتصفح). */
export async function enrollInFreeCourse(
  courseId: string
): Promise<{ success: boolean; error?: string; slug?: string }> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'يجب تسجيل الدخول أولاً' };
  if (!mongoose.isValidObjectId(courseId)) return { success: false, error: 'دورة غير صالحة' };

  try {
    await connectToDatabase();
    const course = (await Course.findById(courseId).select('title slug price').lean()) as unknown as {
      title: string;
      slug: string;
      price: number;
    } | null;
    if (!course) return { success: false, error: 'الدورة غير متاحة' };
    if (course.price > 0) return { success: false, error: 'هذه الدورة مدفوعة' };

    const userId = session.user.id;
    const exists = await Enrollment.findOne({ userId, courseId }).select('_id').lean();
    if (!exists) {
      await Enrollment.create({ userId, courseId, courseSlug: course.slug, courseTitle: course.title });
    }
    return { success: true, slug: course.slug };
  } catch (err) {
    console.error('[enrollInFreeCourse] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء التسجيل' };
  }
}
