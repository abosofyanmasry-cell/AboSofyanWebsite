'use client';

import { useState, useEffect, ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { verifyAdminPasskey, isAdminDeviceTrusted, forgetAdminDevice } from '@/actions/admin';
import { getAdminAccessInfo } from '@/actions/site-content';
import { getMyAccessibleGames } from '@/actions/games';
import { AdminContext } from '@/lib/admin-context';
import {
  Lock,
  Users,
  Ticket,
  LayoutDashboard,
  LogOut,
  Percent,
  Star,
  FileText,
  ShieldAlert,
  GraduationCap,
  MessageCircle,
  MessageSquare,
  ListChecks,
  UserCog,
  BadgePercent,
  ExternalLink,
  type LucideIcon,
  Flag,
  Eraser,
  Newspaper,
  Gamepad2,
  PanelRightClose,
  PanelRightOpen,
  Database,
  Route,
  Wrench,
  DatabaseBackup,
} from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { useSideMode } from '@/lib/side-mode';

const ADMIN_UNLOCK_KEY = 'admin_unlocked';

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { title: string; items: NavItem[] };

const baseGroups: NavGroup[] = [
  {
    title: 'نظرة عامة',
    items: [{ href: '/admin', label: 'لوحة القيادة', icon: LayoutDashboard }],
  },
  {
    title: 'المحتوى',
    items: [
      { href: '/admin/content', label: 'محتوى الموقع', icon: FileText },
      { href: '/admin/articles', label: 'المقالات', icon: Newspaper },
      { href: '/admin/courses', label: 'الدورات والخصومات', icon: Percent },
      { href: '/admin/tracks', label: 'المسارات', icon: Route },
      { href: '/admin/quizzes', label: 'اختبارات الدروس', icon: ListChecks },
      { href: '/admin/consultations', label: 'باقات الاستشارات', icon: MessageCircle },
    ],
  },
  {
    title: 'المبيعات والتقييمات',
    items: [
      { href: '/admin/discount-codes', label: 'أكواد الخصم', icon: BadgePercent },
      { href: '/admin/invitations', label: 'أكواد الدعوة', icon: Ticket },
      { href: '/admin/reviews', label: 'التقييمات', icon: Star },
    ],
  },
  {
    title: 'المستخدمون',
    items: [
      { href: '/admin/users', label: 'المستخدمين', icon: Users },
      { href: '/admin/students', label: 'الطلاب والدورات', icon: GraduationCap },
      { href: '/admin/insights', label: 'المتابعة والأجهزة', icon: ListChecks },
      { href: '/staff/questions', label: 'أسئلة تنتظر الرد', icon: MessageSquare },
    ],
  },
];

/** تظهر فقط لمدرب الدردشة النشط (المدير الرئيسي افتراضيًا، أو المدير الذي تم تعيينه) */
const chatTrainerNavItems: NavItem[] = [
  { href: '/admin/messages', label: 'رسائل الطلاب', icon: MessageSquare },
];

/** جروبات الدورات وبلاغات الدردشة وحذف السجل — لكل المدراء */
const chatModerationNavItems: NavItem[] = [
  { href: '/admin/groups', label: 'جروبات الدورات', icon: Users },
  { href: '/admin/chat-reports', label: 'بلاغات الدردشة', icon: Flag },
  { href: '/admin/chat-cleanup', label: 'حذف سجل الدردشة', icon: Eraser },
];

/** يظهر فقط للمدير الرئيسي — لا يظهر لأي مدير إضافي مهما كانت صلاحياته */
/** يظهر لكل المدراء بنفس الصلاحيات */
const gamesNavItem: NavItem = { href: '/admin/games', label: 'ألعاب', icon: Gamepad2 };

/** مساحة تخزين قاعدة البيانات — لكل المدراء */
const storageNavItem: NavItem = { href: '/admin/storage', label: 'مساحة التخزين', icon: Database };

/** إيقاف الموقع (وضع الصيانة) — لكل المدراء */
const maintenanceNavItem: NavItem = { href: '/admin/maintenance', label: 'إيقاف الموقع', icon: Wrench };

/** نسخ احتياطي واستعادة — للمدير الرئيسي فقط */
const backupNavItem: NavItem = { href: '/admin/backup', label: 'نسخ احتياطي واستعادة', icon: DatabaseBackup };

const ownerOnlyNavItem: NavItem = { href: '/admin/managers', label: 'المدراء', icon: UserCog };

/** يظهر لأي مدير (بما فيهم المدير الرئيسي) — كل مدير يقدر يضيف مشرفين تعليقات */
const supervisorsNavItem: NavItem = { href: '/admin/supervisors', label: 'مشرفو التعليقات', icon: ShieldAlert };

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [unlocked, setUnlocked] = useState(false);
  const [init, setInit] = useState(false);
  const [passkey, setPasskey] = useState('');
  const [passkeyError, setPasskeyError] = useState('');
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState<boolean | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [isChatTrainer, setIsChatTrainer] = useState(false);
  const [canSeeGames, setCanSeeGames] = useState(false);
  const { mode: sideMode, toggle: toggleSide } = useSideMode();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem(ADMIN_UNLOCK_KEY);
      if (stored === 'true') {
        setUnlocked(true);
        setInit(true);
        return;
      }
    }
    isAdminDeviceTrusted()
      .then((ok) => ok && setUnlocked(true))
      .catch(() => {})
      .finally(() => setInit(true));
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAuthorizedAdmin(null);
      setIsOwner(false);
      setCanSeeGames(false);
      setIsChatTrainer(false);
      return;
    }
    let cancelled = false;
    getMyAccessibleGames().then((list) => {
      if (!cancelled) setCanSeeGames(list.length > 0);
    });
    getAdminAccessInfo().then(({ isAdmin, isOwner, isChatTrainer }) => {
      if (cancelled) return;
      setIsAuthorizedAdmin(isAdmin);
      setIsOwner(isOwner);
      setIsChatTrainer(isChatTrainer);
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  const doUnlock = () => {
    setUnlocked(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(ADMIN_UNLOCK_KEY, 'true');
    }
  };

  const handleLock = () => {
    forgetAdminDevice().catch(() => {});
    setUnlocked(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(ADMIN_UNLOCK_KEY);
    }
  };

  const submitPasskey = async () => {
    setPasskeyLoading(true);
    const ok = await verifyAdminPasskey(passkey);
    if (ok) doUnlock();
    else setPasskeyError('مفتاح الوصول غير صحيح');
    setPasskeyLoading(false);
  };

  const loadingSkeleton = (
    <main className="section py-8">
      <div className="container">
        <div className="animate-pulse space-y-3">
          <div className="h-8 w-48 bg-glass-white-8 rounded-md" />
          <div className="h-40 w-full bg-glass-white-8 rounded-lg" />
        </div>
      </div>
    </main>
  );

  if (!init) return loadingSkeleton;

  if (!session) {
    return (
      <main className="section py-16">
        <div className="container text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl icon-tile mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <p className="text-text-secondary">يجب تسجيل الدخول للوصول إلى هذه الصفحة</p>
        </div>
      </main>
    );
  }

  if (isAuthorizedAdmin === null) return loadingSkeleton;

  if (isAuthorizedAdmin === false) {
    return (
      <main className="section py-16">
        <div className="container max-w-sm mx-auto text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4" style={{ background: 'var(--color-error-bg)' }}>
            <ShieldAlert className="w-8 h-8 text-error" />
          </div>
          <h1 className="text-2xl font-extrabold text-text-primary mb-2">غير مصرح</h1>
          <p className="text-text-secondary text-sm">هذا الحساب غير مصرح له بالوصول إلى لوحة المدير</p>
        </div>
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="admin-lock-bg section py-16 min-h-[70vh] flex items-center">
        <div className="container max-w-sm mx-auto">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl icon-tile mb-5 animate-pulse-ring">
              <Lock className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-text-primary mb-2">دخول المشرف</h1>
            <p className="text-text-secondary text-sm">أدخل مفتاح الوصول للمتابعة</p>
          </div>
          <div className="panel !p-6 shadow-[var(--shadow-card-lg)]">
            <input
              type="password"
              value={passkey}
              onChange={(e) => {
                setPasskey(e.target.value);
                setPasskeyError('');
              }}
              placeholder="مفتاح الوصول"
              className="w-full p-3 rounded-[var(--radius-md)] bg-bg-secondary text-text-primary border border-glass-white-10 mb-4 text-center outline-none focus:border-accent"
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitPasskey();
              }}
              autoFocus
            />
            <button
              onClick={submitPasskey}
              disabled={passkeyLoading}
              className="btn-shine w-full inline-flex items-center justify-center rounded-[var(--radius-md)] font-bold h-11 px-5 text-sm gap-2 bg-gradient-to-br from-accent-500 to-accent-600 text-white hover:shadow-[var(--shadow-accent)] disabled:opacity-60 transition-all duration-150"
            >
              {passkeyLoading ? 'جاري التحقق...' : 'دخول'}
            </button>
            {passkeyError && <p className="text-error text-sm mt-3 text-center">{passkeyError}</p>}
          </div>
        </div>
      </main>
    );
  }

  // ── Build nav (same permissions as before) ──
  const groups: NavGroup[] = baseGroups.map((grp) =>
    canSeeGames && grp.title === 'المحتوى'
      ? { ...grp, items: [...grp.items.slice(0, 2), gamesNavItem, ...grp.items.slice(2)] }
      : grp
  );
  const chatItems: NavItem[] = [
    ...(isChatTrainer ? chatTrainerNavItems : []),
    ...(isAuthorizedAdmin || isOwner ? chatModerationNavItems : []),
  ];
  if (chatItems.length) groups.push({ title: 'التواصل', items: chatItems });
  const adminItems: NavItem[] = [];
  if (isAuthorizedAdmin) adminItems.push(supervisorsNavItem, storageNavItem, maintenanceNavItem);
  if (isOwner) adminItems.push(backupNavItem, ownerOnlyNavItem);
  if (adminItems.length) groups.push({ title: 'الإدارة', items: adminItems });

  const allItems = groups.flatMap((g) => g.items);
  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(href + '/');
  const current = allItems.find((i) => isActive(i.href)) ?? (pathname.startsWith('/admin/students') ? allItems.find((i) => i.href === '/admin/students') : undefined);

  return (
    <AdminContext.Provider value={{ unlocked }}>
      <div className="admin-shell min-h-screen lg:flex">
        {/* ── Sidebar ── */}
        <aside className="admin-sidebar lg:w-72 lg:shrink-0">
          <div className="admin-sidebar-inner">
            <div className="admin-brand">
              <div className="admin-brand-icon">
                <LayoutDashboard size={20} />
              </div>
              <div className="admin-brand-text">
                <p className="admin-brand-title">لوحة التحكم</p>
                <p className="admin-brand-sub">أبو سفيان</p>
              </div>
              <button
                onClick={handleLock}
                className="lg:hidden mr-auto p-2 rounded-xl text-text-secondary hover:text-error hover:bg-[var(--color-error-bg)] transition-colors"
                title="قفل لوحة التحكم"
                aria-label="قفل لوحة التحكم"
              >
                <LogOut size={18} />
              </button>
            </div>

            {/* Desktop: grouped nav */}
            <nav className="admin-nav hidden lg:flex thin-scrollbar" aria-label="قائمة لوحة التحكم">
              {groups.map((group) => (
                <div key={group.title} className="admin-group">
                  <p className="admin-group-title">
                    <span>{group.title}</span>
                  </p>
                  <div className="admin-group-items">
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={item.label}
                        aria-current={isActive(item.href) ? 'page' : undefined}
                        className={cn('admin-nav-link', isActive(item.href) && 'is-active')}
                      >
                        <item.icon size={18} className="admin-nav-icon" />
                        <span className="admin-nav-label">{item.label}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            {/* Mobile: horizontal chips */}
            <nav className="lg:hidden flex gap-2 overflow-x-auto pb-1 thin-scrollbar" aria-label="قائمة لوحة التحكم">
              {allItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={cn('admin-chip', isActive(item.href) && 'is-active')}
                >
                  <item.icon size={15} />
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="admin-sidebar-footer hidden lg:flex">
              <button
                onClick={toggleSide}
                className="admin-nav-link"
                title={sideMode === 'mini' ? 'توسيع القائمة' : 'تصغير القائمة'}
                aria-label={sideMode === 'mini' ? 'توسيع القائمة' : 'تصغير القائمة'}
              >
                {sideMode === 'mini' ? <PanelRightOpen size={18} className="admin-nav-icon" /> : <PanelRightClose size={18} className="admin-nav-icon" />}
                <span className="admin-nav-label">{sideMode === 'mini' ? 'توسيع القائمة' : 'تصغير القائمة'}</span>
              </button>
              <Link href="/" className="admin-nav-link" target="_blank" title="عرض الموقع">
                <ExternalLink size={18} className="admin-nav-icon" />
                <span className="admin-nav-label">عرض الموقع</span>
              </Link>
              <button onClick={handleLock} className="admin-nav-link admin-nav-danger" title="قفل لوحة التحكم">
                <LogOut size={18} className="admin-nav-icon" />
                <span className="admin-nav-label">قفل اللوحة</span>
              </button>
            </div>
          </div>
        </aside>

        {/* ── Page Content ── */}
        <main className="admin-main flex-1 min-w-0">
          {!pathname.startsWith('/admin/games') && (
          <div className="admin-topbar">
            <div className="flex items-center gap-2 text-sm text-text-muted min-w-0">
              <Link href="/admin" className="hover:text-accent transition-colors">الإدارة</Link>
              {current && current.href !== '/admin' && (
                <>
                  <span>/</span>
                  <span className="font-semibold text-text-primary truncate">{current.label}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
              </span>
              {session.user?.name ?? 'مدير'}
            </div>
          </div>
          )}
          <div className="px-4 md:px-8 py-6 md:py-8 max-w-[1400px] mx-auto animate-drift-up">{children}</div>
        </main>
      </div>
    </AdminContext.Provider>
  );
}
