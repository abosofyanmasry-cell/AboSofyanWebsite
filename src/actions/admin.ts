'use server';

import { auth } from '@/lib/auth';
import { isCurrentUserAdmin, isCurrentUserOwner } from '@/actions/site-content';
import { safeEqual, rateLimit } from '@/lib/security';
import { verifyPasskeyHash } from '@/lib/password';
import { currentDeviceId } from '@/lib/devices';
import { connectToDatabase } from '@/lib/mongodb';
import { User } from '@/models/User';

/**
 * التحقق من مفتاح دخول لوحة المدير.
 * التحسينات: لازم المستخدم يكون مدير فعلًا، مقارنة بزمن ثابت، وحد للمحاولات (5 كل 15 دقيقة).
 * ملاحظة: هذا المفتاح طبقة إضافية فقط؛ الحماية الحقيقية هي فحص isCurrentUserAdmin داخل كل Server Action.
 */
export async function verifyAdminPasskey(passkey: string): Promise<boolean> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return false;

  if (typeof passkey !== 'string' || passkey.length === 0 || passkey.length > 200) return false;

  if (!rateLimit(`passkey:${userId}`, 5, 15 * 60 * 1000).ok) return false;

  if (!(await isCurrentUserAdmin())) return false;

  // الأفضل: مفتاح مشفّر (scripts/hash-passkey.mjs). النص الصريح مدعوم مؤقتًا للتوافق
  const hashed = process.env.ADMIN_PASSKEY_HASH;
  if (hashed) return remember(userId, await verifyPasskeyHash(passkey, hashed));

  const valid = process.env.ADMIN_PASSKEY;
  if (!valid) return false;
  return remember(userId, safeEqual(passkey, valid));
}

/** يحفظ هذا الجهاز كموثوق بعد نجاح المفتاح، إلا لو المدير الرئيسي منع ذلك */
async function remember(userId: string, ok: boolean): Promise<boolean> {
  const device = currentDeviceId();
  if (ok && device) {
    await connectToDatabase();
    await User.updateOne(
      { _id: userId, adminRememberBlocked: { $ne: true } },
      { $addToSet: { adminTrustedDevices: device } }
    );
  }
  return ok;
}

export async function isAdminDeviceTrusted(): Promise<boolean> {
  const session = await auth();
  const device = currentDeviceId();
  if (!session?.user?.id || !device || !(await isCurrentUserAdmin())) return false;
  await connectToDatabase();
  return Boolean(
    await User.exists({ _id: session.user.id, adminTrustedDevices: device, adminRememberBlocked: { $ne: true } })
  );
}

export async function forgetAdminDevice(): Promise<void> {
  const session = await auth();
  const device = currentDeviceId();
  if (!session?.user?.id || !device) return;
  await connectToDatabase();
  await User.updateOne({ _id: session.user.id }, { $pull: { adminTrustedDevices: device } });
}

/** للمدير الرئيسي فقط */
export async function getManagersTrust() {
  if (!(await isCurrentUserOwner())) return null;
  await connectToDatabase();
  const list = (await User.find({ role: 'manager' })
    .select('name email adminRememberBlocked adminTrustedDevices')
    .lean()) as unknown as { name: string; email: string; adminRememberBlocked?: boolean; adminTrustedDevices?: string[] }[];
  return list.map((m) => ({
    name: m.name,
    email: m.email,
    blocked: Boolean(m.adminRememberBlocked),
    saved: m.adminTrustedDevices?.length ?? 0,
  }));
}

export async function setManagerRememberBlocked(email: string, blocked: boolean): Promise<void> {
  if (!(await isCurrentUserOwner())) return;
  await connectToDatabase();
  await User.updateOne(
    { email: String(email), role: 'manager' },
    { $set: { adminRememberBlocked: Boolean(blocked), adminTrustedDevices: [] } }
  );
}
