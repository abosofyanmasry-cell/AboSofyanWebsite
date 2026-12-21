// ============================================================
// Dashboard Page — الملف الشخصي + روابط لوحة الطالب
// Server Component: الجلسة والبيانات تُجلب على السيرفر بالتوازي مع أول رسم
// (بدل انتظار الجلسة في المتصفح ثم 3 طلبات Server Actions متتالية).
// ============================================================

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getMyProfile } from '@/actions/auth';
import { getMyPlatformFeedback } from '@/actions/platform-feedback';
import { DashboardClient } from '@/components/features/DashboardClient';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const [profile, feedback] = await Promise.all([getMyProfile(), getMyPlatformFeedback()]);

  return (
    <DashboardClient
      initialProfile={profile}
      fallbackName={session.user.name ?? ''}
      fallbackEmail={session.user.email ?? ''}
      initialFeedback={feedback ? { rating: feedback.rating, comment: feedback.comment } : null}
    />
  );
}
