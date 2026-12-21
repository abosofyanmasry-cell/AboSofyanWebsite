import crypto from 'crypto';
import { Progress } from '@/models/Progress';

/** كود تحقق فريد وسهل القراءة، مثل: CERT-7K2F9QRT3A1B */
export function generateCertificateCode(): string {
  return `CERT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

/**
 * يضمن أن لكل طالب أنهى الدورة مفتاح شهادة (certificateCode) وتاريخ إتمام.
 * الطلاب الذين أنهوا الدورة قبل إضافة نظام المفاتيح، أو بطريقة لم تُسجَّل فيها
 * المفاتيح، لم يكن لديهم كود فيظهر فارغاً على الشهادة؛ هذه الدالة تُنشئه مرة
 * واحدة فقط ثم يبقى ثابتاً. (ملف خادم فقط — ليس Server Action حتى لا يُستدعى من المتصفح)
 */
export async function ensureCertificateCode(
  userId: string,
  courseId: string
): Promise<{ certificateCode?: string; completedAt?: Date }> {
  const doc = (await Progress.findOne({ userId, courseId })
    .select('completedAt certificateCode updatedAt')
    .lean()) as { completedAt?: Date; certificateCode?: string; updatedAt?: Date } | null;
  if (!doc) return {};
  if (doc.certificateCode) return { certificateCode: doc.certificateCode, completedAt: doc.completedAt };

  const completedAt = doc.completedAt || doc.updatedAt || new Date();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateCertificateCode();
    try {
      const res = await Progress.updateOne(
        { userId, courseId, certificateCode: { $exists: false } },
        { $set: { certificateCode: code, completedAt } }
      );
      if (res.matchedCount === 0) {
        // طلب آخر سبقنا وأنشأ الكود — نقرأه
        const again = (await Progress.findOne({ userId, courseId })
          .select('completedAt certificateCode')
          .lean()) as { completedAt?: Date; certificateCode?: string } | null;
        return { certificateCode: again?.certificateCode, completedAt: again?.completedAt };
      }
      return { certificateCode: code, completedAt };
    } catch (e) {
      if ((e as { code?: number })?.code !== 11000) throw e; // تعارض نادر في الكود → نجرّب كوداً جديداً
    }
  }
  return { completedAt };
}
