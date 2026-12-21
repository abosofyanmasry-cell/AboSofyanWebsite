'use server';

import { auth } from '@/lib/auth';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { safeEqual, rateLimit } from '@/lib/security';
import { verifyPasskeyHash } from '@/lib/password';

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
  if (hashed) return verifyPasskeyHash(passkey, hashed);

  const valid = process.env.ADMIN_PASSKEY;
  if (!valid) return false;
  return safeEqual(passkey, valid);
}
