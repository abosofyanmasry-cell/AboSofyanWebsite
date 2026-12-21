'use client';

// ============================================================
// UserMenu — زرار واحد (صورة + اسم الحساب + سهم) يفتح قائمة الحساب:
// لوحة إدارة الطالب / الدردشات / تغيير الثيم / تسجيل الخروج
// الضغط على الاسم أو الصورة أو السهم = نفس القائمة.
// القائمة بتتعرض في Portal وبتتموضع جوه حدود الشاشة (موبايل/تابلت/ديسكتوب).
// ============================================================

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Gamepad2, ShieldCheck, MonitorSmartphone, LayoutDashboard, LogOut, MessagesSquare, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useChatBadge } from '@/components/layout/ChatHeaderButton';
import { useGamesHref } from '@/components/layout/GamesHeaderButton';
import { isCurrentUserStaff, getAdminAccessInfo } from '@/actions/site-content';

interface UserMenuProps {
  userName?: string | null;
  userAvatar?: string | null;
}

const PANEL_MAX_WIDTH = 280;
const EDGE_GAP = 10;

export function UserMenu({ userName, userAvatar }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || '';
  const { theme, toggleTheme } = useTheme();
  const { badge, href: chatHref, active: chatActive } = useChatBadge(true);

  // الألعاب تظهر فقط لمن فُعّلت له (نفس منطق الزر القديم في الهيدر)
  const gamesHref = useGamesHref();

  const displayName = userName || 'الطالب';

  const [isStaff, setIsStaff] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (!open) return;
    isCurrentUserStaff().then(setIsStaff).catch(() => {});
    getAdminAccessInfo().then((a) => setIsAdmin(a.isAdmin)).catch(() => {});
  }, [open]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const width = Math.min(PANEL_MAX_WIDTH, vw - EDGE_GAP * 2);
    // نحاذي حافة القائمة اليمنى مع حافة الزرار اليمنى، ثم نقصّها جوه الشاشة
    const desired = rect.right - width;
    const left = Math.max(EDGE_GAP, Math.min(desired, vw - width - EDGE_GAP));
    setPos({ top: rect.bottom + 8, left, width });
  }, []);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('orientationchange', updatePosition);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('orientationchange', updatePosition);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, updatePosition]);

  // إغلاق عند تغيّر الصفحة
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    setOpen(false);
    await signOut({ redirect: true, callbackUrl: '/' });
  };

  const itemClass =
    'user-menu-item flex w-full items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm font-bold text-text-primary transition-colors hover:bg-[var(--accent-soft)] focus-visible:bg-[var(--accent-soft)]';
  const iconClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-accent-text';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`قائمة الحساب — ${displayName}`}
        className={cn(
          'user-menu-trigger flex min-w-0 shrink-0 items-center gap-1.5 rounded-full py-1 ps-1 pe-1.5 text-sm text-text-secondary transition-colors hover:bg-glass-white-8 hover:text-accent sm:gap-2 sm:ps-1.5 sm:pe-2',
          open && 'bg-glass-white-8 text-accent'
        )}
      >
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-glass)] ring-1 ring-glass-white-15">
          <span className="relative block h-full w-full overflow-hidden rounded-full">
            {userAvatar ? (
              <Image src={userAvatar} alt="" fill sizes="32px" className="object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-xs font-bold">
                {displayName.charAt(0)}
              </span>
            )}
          </span>
          {badge.total > 0 && (
            <span className="absolute -top-1 -end-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-accent px-[3px] text-[9px] font-bold leading-none text-white">
              {badge.total > 9 ? '9+' : badge.total}
            </span>
          )}
        </span>
        <span className="hidden max-w-[8rem] truncate font-medium sm:inline lg:max-w-[12rem]">{displayName}</span>
        <ChevronDown size={16} className={cn('shrink-0 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.div
                ref={panelRef}
                role="menu"
                aria-label="قائمة الحساب"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.14 }}
                style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width }}
                className="user-menu-panel z-[400] max-h-[calc(100dvh-5.5rem)] overflow-y-auto overscroll-contain rounded-[var(--radius-md)] border border-glass-white-15 bg-[var(--color-bg-secondary)] p-2 shadow-[var(--shadow-card-lg)]"
                dir="rtl"
              >
                {/* رأس القائمة */}
                <div className="mb-1 flex items-center gap-3 border-b border-glass-white-10 px-3 pb-3 pt-2">
                  <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--accent-soft-2)] text-sm font-bold text-accent-text">
                    {userAvatar ? (
                      <Image src={userAvatar} alt="" fill sizes="40px" className="object-cover" />
                    ) : (
                      displayName.charAt(0)
                    )}
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-sm font-extrabold text-text-primary">{displayName}</span>
                    <span className="text-xs text-text-muted">حسابي</span>
                  </span>
                </div>

                <Link href="/dashboard" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                  <span className={iconClass}>
                    <LayoutDashboard size={16} />
                  </span>
                  <span className="flex-1 text-start">لوحة إدارة الطالب</span>
                </Link>

                <Link href="/dashboard/devices" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                  <span className={iconClass}>
                    <MonitorSmartphone size={16} />
                  </span>
                  <span className="flex-1 text-start">أجهزتي المسجلة</span>
                </Link>

                {isAdmin && (
                  <Link href="/admin" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                    <span className={iconClass}>
                      <ShieldCheck size={16} />
                    </span>
                    <span className="flex-1 text-start">لوحة المدير</span>
                  </Link>
                )}

                {isStaff && (
                  <Link href="/staff/questions" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
                    <span className={iconClass}>
                      <MessagesSquare size={16} />
                    </span>
                    <span className="flex-1 text-start">أسئلة تنتظر الرد</span>
                  </Link>
                )}

                <Link
                  href={chatHref}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  aria-current={chatActive ? 'page' : undefined}
                  className={cn(itemClass, chatActive && 'bg-[var(--accent-soft)]')}
                >
                  <span className={iconClass}>
                    <MessagesSquare size={16} />
                  </span>
                  <span className="flex-1 text-start">الدردشات</span>
                  {badge.total > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-none text-white">
                      {badge.total > 99 ? '99+' : badge.total}
                    </span>
                  )}
                </Link>

                {gamesHref && (
                  <Link
                    href={gamesHref}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    aria-current={pathname.startsWith(gamesHref) ? 'page' : undefined}
                    className={cn(itemClass, pathname.startsWith(gamesHref) && 'bg-[var(--accent-soft)]')}
                  >
                    <span className={iconClass}>
                      <Gamepad2 size={16} />
                    </span>
                    <span className="flex-1 text-start">الألعاب</span>
                  </Link>
                )}

                <button type="button" role="menuitem" onClick={toggleTheme} className={itemClass}>
                  <span className={iconClass}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</span>
                  <span className="flex-1 text-start">تغيير الثيم</span>
                  <span className="text-xs font-semibold text-text-muted">{theme === 'dark' ? 'داكن' : 'فاتح'}</span>
                </button>

                <div className="my-1 border-t border-glass-white-10" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className={cn(itemClass, 'text-red-600 hover:!bg-red-500/10 dark:text-red-300')}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-600 dark:text-red-300">
                    <LogOut size={16} />
                  </span>
                  <span className="flex-1 text-start">تسجيل الخروج</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
