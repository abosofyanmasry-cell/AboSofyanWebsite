'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  X,
  Home,
  MessageCircle,
  BookOpen,
  Ticket,
  User,
  ChevronLeft,
  ArrowLeft,
  LayoutDashboard,
  LogIn,
  Gamepad2,
  type LucideIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { SITE_NAME } from '@/lib/constants';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: { label: string; href: string }[];
  isAuthenticated: boolean;
  onLoginClick?: () => void;
  /** المسار الحالي لتمييز الرابط النشط */
  activePath?: string;
  userName?: string | null;
  userAvatar?: string | null;
  brandImage?: string;
}

const ICONS: Record<string, LucideIcon> = {
  '/': Home,
  '/consultations': MessageCircle,
  '/courses': BookOpen,
  '/redeem-code': Ticket,
  '/about': User,
  '/admin/games': Gamepad2,
  '/dashboard/games': Gamepad2,
};

function MobileDrawer({
  isOpen,
  onClose,
  navItems,
  isAuthenticated,
  onLoginClick,
  activePath,
  userName,
  userAvatar,
  brandImage,
}: MobileDrawerProps) {
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // إغلاق بمفتاح Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const isActive = (href: string) =>
    href === '/' ? activePath === '/' : !!activePath && (activePath === href || activePath.startsWith(href + '/'));

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            key="drawer-overlay"
            className="fixed inset-0 z-[350] backdrop-blur-[3px]"
            style={{ backgroundColor: 'var(--color-overlay)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.div
            key="drawer-panel"
            className={cn(
              'fixed top-0 right-0 z-[360] flex h-full w-[310px] max-w-[88vw] flex-col overflow-hidden',
              'bg-[var(--color-bg-default)] border-l border-glass-white-10 shadow-2xl'
            )}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الجانبية"
          >
            {/* زخرفة خلفية متوافقة مع ثيم المنصة */}
            <div className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-accent/20 blur-[80px]" />
            <div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-navy-500/15 blur-[80px]" />

            {/* Header: الشعار + إغلاق */}
            <div className="relative flex items-center justify-between gap-3 px-5 pt-5 pb-4">
              <Link href="/" onClick={onClose} className="flex min-w-0 items-center gap-2">
                {brandImage && (
                  <Image
                    src={brandImage}
                    alt={SITE_NAME}
                    width={120}
                    height={28}
                    className="h-7 w-auto shrink-0 object-contain"
                  />
                )}
                <span className="truncate text-xl font-extrabold text-gradient-accent">{SITE_NAME}</span>
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-glass-white-10 bg-glass-white-4 text-text-primary transition-colors hover:bg-glass-white-10"
                aria-label="إغلاق القائمة"
              >
                <X size={18} />
              </button>
            </div>

            {/* بطاقة المستخدم */}
            {isAuthenticated && (
              <Link
                href="/dashboard"
                onClick={onClose}
                className="relative mx-4 mb-3 flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--accent-line)] bg-[var(--accent-soft)] p-3 transition-colors hover:bg-[var(--accent-soft-2)]"
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-accent-600 to-accent-700 text-base font-bold text-white ring-2 ring-white/40">
                  {userAvatar ? (
                    <Image src={userAvatar} alt={userName || 'الطالب'} fill className="object-cover" sizes="44px" />
                  ) : (
                    (userName || 'ط').charAt(0)
                  )}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-sm font-extrabold text-text-primary">{userName || 'الطالب'}</span>
                  <span className="text-xs text-text-secondary">حسابي ولوحة التحكم</span>
                </span>
                <ChevronLeft size={18} className="shrink-0 text-accent-text" />
              </Link>
            )}

            {isAuthenticated && (
              <Link
                href="/chat"
                onClick={onClose}
                className="relative mx-4 mb-3 flex items-center gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-glass-white-4 px-3 py-2.5 text-sm font-semibold text-text-primary transition-colors hover:bg-glass-white-8"
              >
                <MessageCircle size={18} className="text-accent-text" />
                <span className="flex-1">الدردشات</span>
                <ChevronLeft size={16} className="text-text-muted" />
              </Link>
            )}

            {/* روابط التنقل */}
            <nav className="relative flex-1 space-y-1 overflow-y-auto thin-scrollbar px-3 py-1" aria-label="روابط الموقع">
              {navItems.map((item, i) => {
                const Icon = ICONS[item.href] ?? ChevronLeft;
                const active = isActive(item.href);
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.06 + i * 0.045, duration: 0.3 }}
                  >
                    <Link
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'group flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-3 text-[15px] font-semibold transition-all duration-200',
                        active
                          ? 'bg-gradient-to-br from-accent-600 to-accent-700 text-white shadow-[var(--shadow-accent)]'
                          : 'text-text-primary hover:bg-[var(--accent-soft)]'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                          active ? 'bg-white/20 text-white' : 'bg-[var(--accent-soft)] text-accent-text'
                        )}
                      >
                        <Icon size={18} />
                      </span>
                      <span className="flex-1">{item.label}</span>
                      <ChevronLeft
                        size={16}
                        className={cn(
                          'shrink-0 transition-transform group-hover:-translate-x-1',
                          active ? 'text-white/80' : 'text-text-muted'
                        )}
                      />
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            {/* الإجراءات السفلية */}
            <div className="relative space-y-3 border-t border-glass-white-10 bg-[var(--color-bg-secondary)]/80 p-4 backdrop-blur-md">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  onClick={onClose}
                  className="btn-shine flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-600 to-accent-700 text-base font-bold text-white transition-all hover:shadow-[var(--shadow-accent)] active:scale-[0.98]"
                >
                  <LayoutDashboard size={18} />
                  لوحة التحكم
                  <ArrowLeft size={16} />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onLoginClick?.();
                    onClose();
                  }}
                  className="btn-shine flex h-12 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-gradient-to-br from-accent-600 to-accent-700 text-base font-bold text-white transition-all hover:shadow-[var(--shadow-accent)] active:scale-[0.98]"
                >
                  <LogIn size={18} />
                  تسجيل الدخول
                </button>
              )}

              <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] px-3 py-2">
                <span className="text-sm font-semibold text-text-primary">المظهر</span>
                <ThemeToggle />
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export { MobileDrawer };
