// ============================================================
// chat-limits — الحد اليومي لإرسال الصور في الدردشة
// الطالب: 5 صور كل 24 ساعة (في كل المحادثات مجتمعة) — المدير/المدرب: بلا حد
// ============================================================

import { ChatImageUsage } from '@/models/ChatImageUsage';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { isCurrentUserChatTrainer } from '@/actions/managers';

export const DAILY_IMAGE_LIMIT = 5;
const WINDOW_MS = 24 * 60 * 60 * 1000;

export interface ImageQuota {
  unlimited: boolean;
  limit: number;
  used: number;
  remaining: number;
}

export async function getImageQuotaFor(userId: string): Promise<ImageQuota> {
  const [admin, trainer] = await Promise.all([isCurrentUserAdmin(), isCurrentUserChatTrainer()]);
  if (admin || trainer) return { unlimited: true, limit: DAILY_IMAGE_LIMIT, used: 0, remaining: Infinity };
  const used = await ChatImageUsage.countDocuments({ userId, createdAt: { $gt: new Date(Date.now() - WINDOW_MS) } });
  return { unlimited: false, limit: DAILY_IMAGE_LIMIT, used, remaining: Math.max(0, DAILY_IMAGE_LIMIT - used) };
}

/** يتحقق من الحصة ويسجّل صورة واحدة. يُرجع رسالة خطأ لو تجاوز الحد */
export async function consumeImageQuota(userId: string): Promise<{ ok: boolean; error?: string }> {
  const q = await getImageQuotaFor(userId);
  if (q.unlimited) return { ok: true };
  if (q.remaining <= 0) {
    return { ok: false, error: `وصلت للحد الأقصى (${DAILY_IMAGE_LIMIT} صور كل 24 ساعة). حاول لاحقًا` };
  }
  await ChatImageUsage.create({ userId });
  return { ok: true };
}
