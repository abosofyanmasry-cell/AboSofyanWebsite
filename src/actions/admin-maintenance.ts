'use server';

// ============================================================
// وضع الصيانة — لوحة المدير (لكل المدراء)
// ============================================================

import { cookies } from 'next/headers';
import { revalidatePath, revalidateTag } from 'next/cache';
import { connectToDatabase } from '@/lib/mongodb';
import { auth } from '@/lib/auth';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { SiteMaintenance } from '@/models/SiteMaintenance';
import {
  MAINTENANCE_BYPASS_COOKIE,
  MAINTENANCE_DEFAULT_MESSAGE,
  MAINTENANCE_MAX_MESSAGE,
  maintenanceBypassToken,
} from '@/lib/maintenance-shared';

export interface MaintenanceDTO {
  enabled: boolean;
  message: string;
  defaultMessage: string;
  updatedAt: string | null;
  previewActive: boolean;
}

type Result<T> = { success: true; data: T } | { success: false; error: string };

async function setBypassCookie() {
  const token = await maintenanceBypassToken();
  if (!token) return;
  cookies().set(MAINTENANCE_BYPASS_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 6,
  });
}

export async function getMaintenanceSettings(): Promise<Result<MaintenanceDTO>> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح' };
  try {
    await connectToDatabase();
    const doc = await SiteMaintenance.findOne({ key: 'main' }).lean<{
      enabled?: boolean;
      message?: string;
      updatedAt?: Date;
    } | null>();
    const token = await maintenanceBypassToken();
    const previewActive = !!token && cookies().get(MAINTENANCE_BYPASS_COOKIE)?.value === token;
    return {
      success: true,
      data: {
        enabled: !!doc?.enabled,
        message: doc?.message ?? '',
        defaultMessage: MAINTENANCE_DEFAULT_MESSAGE,
        updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
        previewActive,
      },
    };
  } catch (err) {
    console.error('[getMaintenanceSettings]', err);
    return { success: false, error: 'تعذّر قراءة حالة الصيانة' };
  }
}

export async function setMaintenance(input: { enabled: boolean; message: string }): Promise<Result<true>> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح' };
  const message = String(input.message ?? '').trim();
  if (message.length > MAINTENANCE_MAX_MESSAGE) {
    return { success: false, error: `الرسالة طويلة (الحد ${MAINTENANCE_MAX_MESSAGE} حرف)` };
  }
  try {
    await connectToDatabase();
    const session = await auth();
    await SiteMaintenance.findOneAndUpdate(
      { key: 'main' },
      { $set: { enabled: !!input.enabled, message, updatedBy: session?.user?.email ?? '' } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    revalidateTag('maintenance');
    revalidatePath('/maintenance');
    // عند التفعيل نسمح للمدير نفسه بتصفح الموقع الحقيقي (معاينة) لمدة 6 ساعات
    if (input.enabled) await setBypassCookie();
    return { success: true, data: true };
  } catch (err) {
    console.error('[setMaintenance]', err);
    return { success: false, error: 'تعذّر حفظ وضع الصيانة' };
  }
}

/** يفعّل كوكي معاينة الموقع للمدير الحالي (6 ساعات) */
export async function grantMaintenancePreview(): Promise<Result<true>> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح' };
  await setBypassCookie();
  return { success: true, data: true };
}

export async function clearMaintenancePreview(): Promise<Result<true>> {
  if (!(await isCurrentUserAdmin())) return { success: false, error: 'غير مصرح' };
  cookies().delete(MAINTENANCE_BYPASS_COOKIE);
  return { success: true, data: true };
}
