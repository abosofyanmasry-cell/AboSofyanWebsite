// حد الأجهزة (المتصفحات) لكل حساب — سيرفر فقط
import crypto from 'crypto';
import { cookies, headers } from 'next/headers';
import { User } from '@/models/User';

export const MAX_DEVICES = 2;
const COOKIE = 'device_id';
const EXPIRE_MS = 60 * 24 * 60 * 60 * 1000; // يتحرر مكان الجهاز غير المستخدم 60 يومًا

/** يسجّل الجهاز الحالي ويرجع معرّفه، أو null لو الحساب وصل للحد. المالك لا يُحظر (يُستبدل أقدم جهاز) */
export async function registerDevice(userId: string, email: string): Promise<string | null> {
  const jar = cookies();
  const existing = jar.get(COOKIE)?.value;
  const id = existing && /^[a-f0-9]{32}$/.test(existing) ? existing : crypto.randomBytes(16).toString('hex');
  const now = new Date();

  await User.updateOne({ _id: userId }, { $pull: { devices: { lastSeenAt: { $lt: new Date(Date.now() - EXPIRE_MS) } } } });
  const known = await User.updateOne({ _id: userId, 'devices.id': id }, { $set: { 'devices.$.lastSeenAt': now } });
  if (!known.matchedCount) {
    const device = { id, label: (headers().get('user-agent') ?? '').slice(0, 200), createdAt: now, lastSeenAt: now };
    // شرط ذري: لا يوجد جهاز ثانٍ بعد
    const added = await User.updateOne(
      { _id: userId, [`devices.${MAX_DEVICES - 1}`]: { $exists: false } },
      { $push: { devices: device } }
    );
    if (!added.matchedCount) {
      if (email.toLowerCase() !== process.env.ADMIN_EMAIL?.toLowerCase().trim()) return null;
      await User.updateOne({ _id: userId }, { $push: { devices: { $each: [device], $slice: -MAX_DEVICES } } });
    }
  }
  jar.set(COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 400 * 24 * 60 * 60,
  });
  return id;
}

/** هل جهاز هذه الجلسة ما زال مسموحًا؟ (يحدّث آخر ظهور مرة يوميًا) */
export async function isDeviceActive(userId: string, deviceId: string): Promise<boolean> {
  const user = (await User.findById(userId).select('devices').lean()) as {
    devices?: { id: string; lastSeenAt: Date }[];
  } | null;
  const device = user?.devices?.find((d) => d.id === deviceId);
  if (!device) return false;
  if (Date.now() - new Date(device.lastSeenAt).getTime() > 24 * 60 * 60 * 1000) {
    await User.updateOne({ _id: userId, 'devices.id': deviceId }, { $set: { 'devices.$.lastSeenAt': new Date() } });
  }
  return true;
}

/** اسم مقروء للجهاز من الـ user-agent */
export function deviceName(ua = ''): string {
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'جهاز غير معروف';
  const browser = /Edg/.test(ua) ? 'Edge' : /OPR/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'متصفح';
  return `${browser} · ${os}`;
}

export function currentDeviceId(): string | undefined {
  return cookies().get(COOKIE)?.value;
}
