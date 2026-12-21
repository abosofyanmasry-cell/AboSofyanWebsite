'use server';

import { connectToDatabase } from '@/lib/mongodb';
import { Progress } from '@/models/Progress';
import { User } from '@/models/User';
import { Course } from '@/models/Course';

export interface CertificateResult {
  studentName: string;
  courseTitle: string;
  courseSlug: string;
  completedAt: Date;
  certificateCode?: string;
}

async function toResults(
  progresses: { userId: string; courseId: string; completedAt: Date; certificateCode?: string }[]
): Promise<CertificateResult[]> {
  if (progresses.length === 0) return [];

  const userIds = Array.from(new Set(progresses.map((p) => p.userId)));
  const courseIds = Array.from(new Set(progresses.map((p) => p.courseId)));

  const [usersRaw, coursesRaw] = await Promise.all([
    User.find({ _id: { $in: userIds } }).select('_id name').lean(),
    Course.find({ _id: { $in: courseIds } }).select('_id title slug').lean(),
  ]);
  const users = usersRaw as unknown as { _id: unknown; name: string }[];
  const courses = coursesRaw as unknown as { _id: unknown; title: string; slug: string }[];

  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const courseMap = new Map(courses.map((c) => [String(c._id), c]));

  return progresses
    .map((p): CertificateResult | null => {
      const course = courseMap.get(String(p.courseId));
      const user = userMap.get(String(p.userId));
      if (!course || !user) return null;
      return {
        studentName: user.name,
        courseTitle: course.title,
        courseSlug: course.slug,
        completedAt: p.completedAt,
        certificateCode: p.certificateCode,
      };
    })
    .filter((r): r is CertificateResult => r !== null)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
}

/**
 * تحقق عام (بدون تسجيل دخول) من صحة شهادة إتمام باسم الطالب.
 * يبحث عن كل الطلاب الذين أتمّوا دورة كاملة (completedAt موجود) ويطابق
 * الاسم المُدخل بشكل غير حسّاس لحالة الأحرف، بحيث يمكن لأي زائر التأكد
 * من صحة شهادة يحملها طالب.
 */
export async function verifyCertificateByName(name: string): Promise<CertificateResult[]> {
  const query = name.trim().replace(/\s+/g, ' ');
  if (!query) return [];

  try {
    await connectToDatabase();

    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = (await User.find({ name: { $regex: escaped, $options: 'i' } })
      .select('_id')
      .lean()) as unknown as { _id: unknown }[];

    if (users.length === 0) return [];

    const userIds = users.map((u) => String(u._id));

    const progresses = (await Progress.find({
      userId: { $in: userIds },
      completedAt: { $exists: true, $ne: null },
    })
      .select('userId courseId completedAt certificateCode')
      .lean()) as unknown as { userId: string; courseId: string; completedAt: Date; certificateCode?: string }[];

    return toResults(progresses);
  } catch (err) {
    console.error('[verifyCertificateByName] Error:', err);
    return [];
  }
}

/**
 * تحقق عام من صحة شهادة إتمام باستخدام رقم التحقق (Certificate Code) المطبوع
 * على الشهادة نفسها. هذه هي الطريقة الأدق لأنها تعتمد على رقم فريد لكل شهادة
 * بدلاً من الاسم الذي قد يتكرر بين أكثر من طالب.
 */
export async function verifyCertificateByCode(code: string): Promise<CertificateResult[]> {
  const query = code.trim().toUpperCase();
  if (!query) return [];

  try {
    await connectToDatabase();

    const doc = (await Progress.findOne({ certificateCode: query })
      .select('userId courseId completedAt certificateCode')
      .lean()) as unknown as { userId: string; courseId: string; completedAt: Date; certificateCode?: string } | null;

    if (!doc) return [];

    return toResults([doc]);
  } catch (err) {
    console.error('[verifyCertificateByCode] Error:', err);
    return [];
  }
}
