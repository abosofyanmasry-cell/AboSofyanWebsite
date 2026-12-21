// ============================================================
// DashboardSidebar — الشريط الجانبي الثابت للوحة الطالب
// يعيش داخل app/dashboard/layout.tsx فيفضل ثابتًا مع كل تنقّل بين الأقسام،
// والمحتوى الجديد بيظهر بجواره (على يساره في الـ RTL).
// ============================================================

'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  Award,
  BookOpen,
  LogOut,
  MessageCircle,
  Gamepad2,
  Medal,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Trophy,
  MonitorSmartphone,
  User,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { getChatBadge } from '@/actions/chat-hub';
import { useSideMode } from '@/lib/side-mode';

export interface DashboardSidebarProps {
  name: string;
  email: string;
  avatar?: string;
  isAdmin: boolean;
  unreadCount: number;
  /** هل عند المستخدم لعبة متاحة؟ (المدير هو اللي يضيف الطالب) */
  canPlay?: boolean;
}

const linkBase =
  'group flex shrink-0 items-center gap-3 whitespace-nowrap rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-semibold transition-colors duration-200 lg:whitespace-normal';
const linkIdle = 'text-text-secondary hover:bg-[var(--accent-soft)] hover:text-accent-600 dark:hover:text-accent-300';
const linkActive = 'bg-[var(--accent-soft)] text-accent-600 dark:text-accent-300';

function IconBox({ active, danger, children }: { active?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition-colors duration-200',
        active
          ? 'border-transparent bg-gradient-to-br from-accent-500 to-accent-600 text-white'
          : danger
            ? 'border-glass-white-10 bg-[var(--color-bg-default)] text-error'
            : 'border-glass-white-10 bg-[var(--color-bg-default)] text-text-muted group-hover:border-[var(--accent-line)] group-hover:text-accent-600 dark:group-hover:text-accent-300'
      )}
    >
      {children}
    </span>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return <p className="dash-label hidden px-3 pb-1.5 pt-4 text-[11px] font-bold tracking-wide text-text-muted lg:block">{children}</p>;
}

function NavLink({
  href,
  label,
  hint,
  icon,
  active,
  badge,
}: {
  href: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  active: boolean;
  badge?: number;
}) {
  return (
    <Link
      href={href}
      title={hint}
      aria-current={active ? 'page' : undefined}
      className={cn('dash-link', linkBase, active ? linkActive : linkIdle)}
    >
      <IconBox active={active}>{icon}</IconBox>
      <span className="dash-label min-w-0 flex-1 lg:truncate">{label}</span>
      {badge ? (
        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

export function DashboardSidebar({ name, email, avatar, isAdmin, unreadCount, canPlay = false }: DashboardSidebarProps) {
  const pathname = usePathname() || '';
  const [unread, setUnread] = useState(unreadCount);
  const { mode, toggle } = useSideMode();

  // الـ layout مش بيتعمله re-render مع كل تنقّل، فنحدّث عدّاد الرسائل عند تغيّر الصفحة
  useEffect(() => {
    let alive = true;
    getChatBadge()
      .then((b) => alive && setUnread(b.total))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  const handleLogout = useCallback(async () => {
    await signOut({ redirect: true, callbackUrl: '/' });
  }, []);

  const is = (href: string) => (href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(href + '/'));

  return (
    <aside className="dash-aside min-w-0 rounded-[var(--radius-lg)] border border-glass-white-10 bg-[var(--color-bg-secondary)] p-3 lg:sticky lg:top-24 lg:p-4">
      {/* تصغير / توسيع القائمة (على الشاشات الكبيرة) */}
      <div className="mb-2 hidden lg:block">
        <button
          type="button"
          onClick={toggle}
          title={mode === 'mini' ? 'توسيع القائمة' : 'تصغير القائمة'}
          aria-label={mode === 'mini' ? 'توسيع القائمة' : 'تصغير القائمة'}
          className={cn('dash-link w-full', linkBase, linkIdle)}
        >
          <IconBox>{mode === 'mini' ? <PanelRightOpen size={16} /> : <PanelRightClose size={16} />}</IconBox>
          <span className="dash-label min-w-0 flex-1 text-start lg:truncate">{mode === 'mini' ? 'توسيع القائمة' : 'تصغير القائمة'}</span>
        </button>
      </div>
      <div className="dash-profile hidden items-center gap-3 border-b border-glass-white-10 pb-4 lg:flex">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-accent-500 to-navy-700 text-base font-bold text-white">
          {avatar ? (
            <Image src={avatar} alt={name} fill sizes="44px" className="object-cover" />
          ) : (
            name.charAt(0) || '?'
          )}
        </span>
        <span className="dash-label min-w-0">
          <b className="block truncate text-sm font-bold text-text-primary">{name}</b>
          <small dir="ltr" className="block truncate text-start text-xs text-text-muted">
            {email}
          </small>
        </span>
      </div>

      {/* على الموبايل: شريط أفقي قابل للتمرير — على الشاشات الكبيرة: قائمة عمودية */}
      <nav
        aria-label="لوحة التحكم"
        className="flex gap-2 overflow-x-auto pb-1 thin-scrollbar lg:block lg:overflow-visible lg:pb-0"
      >
        <div className="contents lg:block">
          <GroupLabel>التعلّم</GroupLabel>
          <div className="contents lg:flex lg:flex-col lg:gap-1">
            <NavLink
              href="/dashboard/courses"
              label="دوراتي"
              hint="كل الدورات المشترك فيها وتقدّمك في كل واحدة"
              icon={<BookOpen size={16} />}
              active={is('/dashboard/courses')}
            />
            <NavLink
              href="/dashboard/certificates"
              label="شهاداتي"
              hint="شهادات الإتمام اللي حصلت عليها"
              icon={<Award size={16} />}
              active={is('/dashboard/certificates')}
            />
            <NavLink
              href="/dashboard/achievements"
              label="لوحة الإنجازات"
              hint="نقاطك ومستواك ورابط سجل مهاراتك"
              icon={<Trophy size={16} />}
              active={is('/dashboard/achievements')}
            />
            <NavLink
              href="/dashboard/leaderboard"
              label="لوحة الصدارة"
              hint="اجمع نقاطًا مع كل درس تنهيه واختبار تجتازه، وشاهد ترتيبك بين باقي الطلاب"
              icon={<Medal size={16} />}
              active={is('/dashboard/leaderboard')}
            />
            <NavLink
              href="/dashboard/devices"
              label="أجهزتي المسجلة"
              hint="الأجهزة التي تدخل منها إلى حسابك"
              active={is('/dashboard/devices')}
              icon={<MonitorSmartphone size={16} />}
            />
          </div>
        </div>

        {canPlay && (
          <div className="contents lg:block">
            <GroupLabel>ترفيه</GroupLabel>
            <div className="contents lg:flex lg:flex-col lg:gap-1">
              <NavLink
                href="/dashboard/games"
                label="ألعاب"
                hint="العب وتحدّى نفسك في ألعاب مرتبطة بمجال الملابس"
                icon={<Gamepad2 size={16} />}
                active={is('/dashboard/games')}
              />
            </div>
          </div>
        )}

        <div className="contents lg:block">
          <GroupLabel>التواصل</GroupLabel>
          <div className="contents lg:flex lg:flex-col lg:gap-1">
            <NavLink
              href="/chat"
              label="الدردشات"
              hint="تواصل مع المدرب، جروبات دوراتك، وأي طالب آخر في المنصة"
              icon={<MessageCircle size={16} />}
              active={is('/chat')}
              badge={unread}
            />
          </div>
        </div>

        <div className="contents lg:block">
          <GroupLabel>الحساب</GroupLabel>
          <div className="contents lg:flex lg:flex-col lg:gap-1">
            <NavLink
              href="/dashboard"
              label="الملف الشخصي"
              hint="عدّل بياناتك وصورتك الشخصية"
              icon={<User size={16} />}
              active={is('/dashboard')}
            />

            {isAdmin && (
              <Link
                href="/admin"
                title="لديك صلاحية الوصول إلى لوحة تحكم الموقع لإدارة المحتوى والدورات والمستخدمين"
                className={cn('dash-link', linkBase, linkIdle)}
              >
                <IconBox>
                  <ShieldCheck size={16} />
                </IconBox>
                <span className="dash-label min-w-0 flex-1 lg:truncate">لوحة المدير</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="قم بتسجيل الخروج من حسابك للرجوع لاحقاً"
              className={cn('dash-link', linkBase, 'text-start text-error hover:bg-[var(--color-error-bg)] lg:w-full')}
            >
              <IconBox danger>
                <LogOut size={16} />
              </IconBox>
              <span className="dash-label min-w-0 flex-1 lg:truncate">تسجيل الخروج</span>
            </button>
          </div>
        </div>
      </nav>
    </aside>
  );
}
