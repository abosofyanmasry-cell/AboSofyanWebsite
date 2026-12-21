'use server';

import { revalidatePath } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { ConsultationPlan, IConsultationPlan } from '@/models/ConsultationPlan';
import { isCurrentUserAdmin } from '@/actions/site-content';
import consultationPlansSeed from '@/data/consultation-plans.json';
import type { ConsultationPlan as ConsultationPlanType } from '@/types';

function toPlanType(doc: IConsultationPlan): ConsultationPlanType {
  return {
    _id: doc._id.toString(),
    title: doc.title,
    duration: doc.duration,
    type: doc.type,
    price: doc.price,
    description: doc.description,
    idealFor: doc.idealFor,
    features: doc.features,
    isPopular: doc.isPopular,
  };
}

/** يُستخدم في صفحة الاستشارات العامة — لو مفيش باقات في القاعدة، يزرعها من ملف JSON الافتراضي أول مرة */
export async function getConsultationPlansFromDB(): Promise<ConsultationPlanType[]> {
  try {
    await connectToDatabase();
    let docs = await ConsultationPlan.find().sort({ order: 1, createdAt: 1 }).lean<IConsultationPlan[]>();

    if (docs.length === 0) {
      // أول تشغيل: زرع الباقات الافتراضية في القاعدة عشان المدير يقدر يعدلها بعدين
      const seeded = await ConsultationPlan.insertMany(
        consultationPlansSeed.map((p, i) => ({ ...p, _id: undefined, order: i }))
      );
      docs = seeded.map((d) => d.toObject()) as unknown as IConsultationPlan[];
    }

    return docs.map((d) => toPlanType(d as unknown as IConsultationPlan));
  } catch (err) {
    console.error('[getConsultationPlansFromDB] Error:', err);
    return [];
  }
}

export interface ConsultationPlanInput {
  title: string;
  duration: string;
  type: 'online' | 'offline' | 'full';
  price: number;
  description: string;
  idealFor: string[];
  features: string[];
  isPopular?: boolean;
  order?: number;
}

export async function createConsultationPlan(data: ConsultationPlanInput) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const count = await ConsultationPlan.countDocuments();
    const doc = await ConsultationPlan.create({ ...data, order: data.order ?? count });
    revalidatePath('/consultations');
    return { success: true, plan: toPlanType(doc.toObject() as unknown as IConsultationPlan) };
  } catch (err) {
    console.error('[createConsultationPlan] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء إنشاء الباقة' };
  }
}

export async function updateConsultationPlan(id: string, data: Partial<ConsultationPlanInput>) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    const updated = await ConsultationPlan.findByIdAndUpdate(id, { $set: data }, { new: true }).lean();
    if (!updated) return { success: false, error: 'الباقة غير موجودة' };
    revalidatePath('/consultations');
    return { success: true, plan: toPlanType(updated as unknown as IConsultationPlan) };
  } catch (err) {
    console.error('[updateConsultationPlan] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء تحديث الباقة' };
  }
}

export async function deleteConsultationPlan(id: string) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) return { success: false, error: 'غير مصرح لك بهذا الإجراء' };

  try {
    await connectToDatabase();
    await ConsultationPlan.findByIdAndDelete(id);
    revalidatePath('/consultations');
    return { success: true };
  } catch (err) {
    console.error('[deleteConsultationPlan] Error:', err);
    return { success: false, error: 'حدث خطأ أثناء حذف الباقة' };
  }
}
