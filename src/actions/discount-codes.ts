'use server';

import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { DiscountCode, DiscountCodeData } from '@/models/DiscountCode';
import { isCurrentUserAdmin } from '@/actions/site-content';

// ─── Types ──────────────────────────────────────────────────

export interface DiscountCodeInput {
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  stackWithCourseDiscount: boolean;
  isActive?: boolean;
  expiresAt?: string | null;
  maxUses?: number | null;
}

export interface DiscountCodeType {
  _id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  stackWithCourseDiscount: boolean;
  isActive: boolean;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  createdAt: string;
}

function toType(doc: DiscountCodeData & { _id: unknown }): DiscountCodeType {
  return {
    _id: String(doc._id),
    code: doc.code,
    type: doc.type,
    value: doc.value,
    stackWithCourseDiscount: !!doc.stackWithCourseDiscount,
    isActive: !!doc.isActive,
    expiresAt: doc.expiresAt ? new Date(doc.expiresAt).toISOString() : null,
    maxUses: doc.maxUses ?? null,
    usedCount: doc.usedCount ?? 0,
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

// ─── Admin: قراءة القائمة ───────────────────────────────────

export async function getDiscountCodesFromDB(): Promise<DiscountCodeType[]> {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return [];

  try {
    await connectToDatabase();
    const docs = await DiscountCode.find()
      .sort({ createdAt: -1 })
      .lean<(DiscountCodeData & { _id: unknown })[]>();
    return docs.map(toType);
  } catch (err) {
    console.error('[getDiscountCodesFromDB] Error:', err);
    return [];
  }
}

// ─── Admin: إنشاء كود جديد ──────────────────────────────────

export async function createDiscountCode(data: DiscountCodeInput) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  const code = data.code.trim().toUpperCase();
  if (!code) return { success: false, error: 'كود الخصم مطلوب' };
  if (!data.value || data.value <= 0) {
    return { success: false, error: 'قيمة الخصم يجب أن تكون أكبر من صفر' };
  }
  if (data.type === 'percentage' && data.value > 100) {
    return { success: false, error: 'نسبة الخصم لا يمكن أن تتجاوز 100%' };
  }

  try {
    await connectToDatabase();
    const existing = await DiscountCode.findOne({ code });
    if (existing) return { success: false, error: 'هذا الكود مستخدم بالفعل' };

    const doc = await DiscountCode.create({
      code,
      type: data.type,
      value: data.value,
      stackWithCourseDiscount: data.stackWithCourseDiscount,
      isActive: data.isActive ?? true,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
      maxUses: data.maxUses || null,
    });

    revalidatePath('/admin/discount-codes');
    return {
      success: true,
      discountCode: toType(doc.toObject() as DiscountCodeData & { _id: unknown }),
    };
  } catch (err) {
    console.error('[createDiscountCode] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إنشاء الكود' };
  }
}

// ─── Admin: تعديل كود ───────────────────────────────────────

export async function updateDiscountCode(id: string, data: Partial<DiscountCodeInput>) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  if (data.value !== undefined && data.value <= 0) {
    return { success: false, error: 'قيمة الخصم يجب أن تكون أكبر من صفر' };
  }
  if (data.type === 'percentage' && data.value !== undefined && data.value > 100) {
    return { success: false, error: 'نسبة الخصم لا يمكن أن تتجاوز 100%' };
  }

  try {
    await connectToDatabase();

    const update: Omit<Partial<DiscountCodeInput>, 'expiresAt' | 'maxUses'> & {
      expiresAt?: Date | null;
      maxUses?: number | null;
    } = { ...data, expiresAt: undefined, maxUses: undefined };
    if (data.code) update.code = data.code.trim().toUpperCase();
    if ('expiresAt' in data) update.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
    if ('maxUses' in data) update.maxUses = data.maxUses || null;

    if (update.code) {
      const dup = await DiscountCode.findOne({ code: update.code, _id: { $ne: id } });
      if (dup) return { success: false, error: 'هذا الكود مستخدم بالفعل' };
    }

    const updated = await DiscountCode.findByIdAndUpdate(id, { $set: update }, { new: true }).lean<
      DiscountCodeData & { _id: unknown }
    >();
    if (!updated) return { success: false, error: 'الكود غير موجود' };

    revalidatePath('/admin/discount-codes');
    return { success: true, discountCode: toType(updated) };
  } catch (err) {
    console.error('[updateDiscountCode] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث الكود' };
  }
}

// ─── Admin: حذف كود ─────────────────────────────────────────

export async function deleteDiscountCode(id: string) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    await DiscountCode.findByIdAndDelete(id);
    revalidatePath('/admin/discount-codes');
    return { success: true };
  } catch (err) {
    console.error('[deleteDiscountCode] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الكود' };
  }
}

// ─── عام: التحقق من الكود وحساب قيمة الخصم على الطلب ─────────

export interface OrderPricingItem {
  /** السعر الحالي للعنصر (بعد خصم الدورة نفسها إن وجد) */
  price: number;
  /** السعر الأصلي قبل أي خصم */
  originalPrice: number;
  quantity: number;
}

export interface ApplyDiscountResult {
  success: boolean;
  error?: string;
  discountAmount?: number;
  baseAmount?: number;
  finalTotal?: number;
  codeId?: string;
  type?: 'percentage' | 'fixed';
  value?: number;
}

export async function applyDiscountCode(
  code: string,
  items: OrderPricingItem[]
): Promise<ApplyDiscountResult> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { success: false, error: 'من فضلك أدخل كود الخصم' };
  if (!items || items.length === 0) return { success: false, error: 'لا توجد دورة لتطبيق الكود عليها' };

  try {
    await connectToDatabase();
    const doc = await DiscountCode.findOne({ code: normalized }).lean<
      DiscountCodeData & { _id: unknown }
    >();

    if (!doc) return { success: false, error: 'كود الخصم غير صالح' };
    if (!doc.isActive) return { success: false, error: 'هذا الكود غير مُفعّل حاليًا' };
    if (doc.expiresAt && new Date(doc.expiresAt).getTime() < Date.now()) {
      return { success: false, error: 'انتهت صلاحية هذا الكود' };
    }
    if (doc.maxUses && doc.usedCount >= doc.maxUses) {
      return { success: false, error: 'تم استخدام هذا الكود بالحد الأقصى المسموح به' };
    }

    // المبلغ الأساسي الذي يُحسب عليه الخصم، حسب إعداد التراكب مع خصم الدورة:
    // stackWithCourseDiscount = true  → فوق السعر الحالي (بعد خصم الدورة)
    // stackWithCourseDiscount = false → على السعر الأصلي (يلغي خصم الدورة ويحل الكود محله)
    const baseAmount = doc.stackWithCourseDiscount
      ? items.reduce((sum, i) => sum + i.price * i.quantity, 0)
      : items.reduce((sum, i) => sum + i.originalPrice * i.quantity, 0);

    if (baseAmount <= 0) return { success: false, error: 'لا يمكن تطبيق الكود على هذا الطلب' };

    let discountAmount = doc.type === 'percentage' ? (baseAmount * doc.value) / 100 : doc.value;
    discountAmount = Math.min(discountAmount, baseAmount);
    discountAmount = Math.round(discountAmount * 100) / 100;

    const finalTotal = Math.round((baseAmount - discountAmount) * 100) / 100;

    return {
      success: true,
      discountAmount,
      baseAmount,
      finalTotal,
      codeId: String(doc._id),
      type: doc.type,
      value: doc.value,
    };
  } catch (err) {
    console.error('[applyDiscountCode] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء التحقق من الكود' };
  }
}

// ─── عام: تسجيل استخدام الكود بعد تأكيد الطلب فعليًا ─────────

export async function registerDiscountCodeUsage(codeId: string) {
  try {
    await connectToDatabase();
    await DiscountCode.findByIdAndUpdate(codeId, { $inc: { usedCount: 1 } });
    return { success: true };
  } catch (err) {
    console.error('[registerDiscountCodeUsage] Error:', err);
    return { success: false };
  }
}
