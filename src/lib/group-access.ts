// ============================================================
// group-access — عضوية جروب الدورة الفعلية
// = المشتركون في الدورة − من أزالهم المدير + من أضافهم المدير يدويًا
// ============================================================

import { Enrollment } from '@/models/Enrollment';
import { GroupMemberOverride } from '@/models/GroupMemberOverride';

/** معرّفات أعضاء الجروب الفعليين لدورة */
export async function effectiveMemberIds(courseId: string): Promise<string[]> {
  const [enrollments, overrides] = await Promise.all([
    Enrollment.find({ courseId }).select('userId').lean<{ userId: string }[]>(),
    GroupMemberOverride.find({ courseId }).lean<{ userId: string; mode: 'removed' | 'added' }[]>(),
  ]);
  const ids = new Set(enrollments.map((e) => e.userId));
  for (const o of overrides) {
    if (o.mode === 'removed') ids.delete(o.userId);
    else ids.add(o.userId);
  }
  return Array.from(ids);
}

export async function isGroupMember(userId: string, courseId: string): Promise<boolean> {
  const override = await GroupMemberOverride.findOne({ courseId, userId }).lean<{ mode: 'removed' | 'added' } | null>();
  if (override) return override.mode === 'added';
  const enrolled = await Enrollment.findOne({ userId, courseId }).select('_id').lean();
  return !!enrolled;
}

/** معرّفات دورات جروبات المستخدم الفعلية */
export async function myGroupCourseIds(userId: string): Promise<string[]> {
  const [enrollments, overrides] = await Promise.all([
    Enrollment.find({ userId }).select('courseId').lean<{ courseId: string }[]>(),
    GroupMemberOverride.find({ userId }).lean<{ courseId: string; mode: 'removed' | 'added' }[]>(),
  ]);
  const ids = new Set(enrollments.map((e) => e.courseId));
  for (const o of overrides) {
    if (o.mode === 'removed') ids.delete(o.courseId);
    else ids.add(o.courseId);
  }
  return Array.from(ids);
}
