import { ActivityLog } from '@/models/ActivityLog';
import { toDateKey } from '@/lib/gamification';

/** يسجّل أن الطالب كان نشطًا اليوم (مرة واحدة فقط لكل يوم) — تُستدعى بعد أي إنجاز فعلي (مشاهدة درس/حل اختبار) */
export async function logDailyActivity(userId: string): Promise<void> {
  try {
    const date = toDateKey(new Date());
    await ActivityLog.updateOne({ userId, date }, { $setOnInsert: { userId, date } }, { upsert: true });
  } catch (err) {
    // فشل تسجيل النشاط لا يجب أن يوقف العملية الأساسية (مشاهدة الدرس/إرسال الاختبار)
    console.error('[logDailyActivity] Error:', err);
  }
}
