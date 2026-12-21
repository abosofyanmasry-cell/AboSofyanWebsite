// ============================================================
// Dashboard Layout — الشريط الجانبي (يمين) ثابت + المحتوى بجواره (يسار)
// أي صفحة داخل /dashboard بتظهر جوه {children} من غير ما الشريط يتغيّر أو يتحمّل من جديد.
// ============================================================

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getMyProfile } from '@/actions/auth';
import { isCurrentUserAdmin } from '@/actions/site-content';
import { getUnreadChatCountForStudent } from '@/actions/chat';
import { getMyAccessibleGames } from '@/actions/games';
import { DashboardSidebar } from '@/components/features/DashboardSidebar';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const [profile, isAdmin, unreadCount, games] = await Promise.all([
    getMyProfile(),
    isCurrentUserAdmin(),
    getUnreadChatCountForStudent(),
    getMyAccessibleGames(),
  ]);

  return (
    <div className="section py-6 md:py-12">
      <div className="container min-w-0">
        <div className="dash-grid grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <DashboardSidebar
            name={profile?.name || session.user.name || 'مستخدم'}
            email={profile?.email || session.user.email || ''}
            avatar={profile?.avatar}
            isAdmin={isAdmin}
            unreadCount={unreadCount}
            canPlay={games.length > 0}
          />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
