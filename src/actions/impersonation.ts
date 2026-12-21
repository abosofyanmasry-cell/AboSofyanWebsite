'use server';

import { auth, unstable_update } from '@/lib/auth';
import { checkImpersonation } from '@/lib/impersonation';

/**
 * الدخول بحساب طالب (للمدراء ومدرب الدردشة). التحقق يتم هنا ثم مرة ثانية
 * داخل jwt callback، فلا يمكن تجاوزه من المتصفح.
 */
export async function startImpersonation(
  studentId: string
): Promise<{ success: boolean; error?: string }> {
  const session = await auth();
  const realId = session?.user?.impersonatedBy?.id ?? session?.user?.id;
  if (!realId) return { success: false, error: 'يجب تسجيل الدخول أولاً' };

  const check = await checkImpersonation(realId, studentId);
  if (!check.ok) return { success: false, error: check.error };

  await unstable_update({ impersonate: { userId: studentId } } as never);
  return { success: true };
}

/** الرجوع من حساب الطالب إلى حساب المدير الحقيقي */
export async function stopImpersonation(): Promise<{ success: boolean }> {
  const session = await auth();
  if (!session?.user?.impersonatedBy) return { success: true };

  await unstable_update({ impersonate: null } as never);
  return { success: true };
}
