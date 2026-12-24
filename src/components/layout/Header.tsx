'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { LogIn, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { UserMenu } from '@/components/layout/UserMenu';
import { NotificationBell } from '@/components/layout/NotificationBell';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export interface NavItem {
  label: string;
  href: string;
  isActive?: boolean;
}

export interface HeaderProps {
  navItems: NavItem[];
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  userName?: string | null;
  userAvatar?: string | null;
  brandImage?: string;
  brandImageDark?: string;
  onLoginClick: () => void;
  onMobileMenuToggle: () => void;
}

const SCROLL_THRESHOLD = 50;

function Header({
  navItems,
  isAuthenticated,
  isLoadingAuth,
  userName,
  userAvatar,
  brandImage,
  brandImageDark,
  onLoginClick,
  onMobileMenuToggle,
}: HeaderProps) {
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
      // شريط تقدّم القراءة: بنحدّثه مباشرة من غير إعادة رسم للهيدر
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      data-site-header
      className={cn(
        // شريط عائم أسفل شريط الإعلان (مثل المرجع): هوامش جانبية + حواف دائرية
        'fixed top-[calc(var(--promo-h,0px)+8px)] inset-x-2 md:inset-x-5 z-[300] h-[54px] md:h-[62px]',
        'rounded-2xl md:rounded-full border border-glass-white-15',
        'bg-[var(--color-header-bg)] md:backdrop-blur-md',
        'transition-shadow duration-200',
        scrolled ? 'shadow-lg' : 'shadow-md'
      )}
    >
      {/* شريط تقدّم التمرير */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-[3px] block h-[3px] overflow-hidden rounded-full md:inset-x-10">
        <span
          ref={progressRef}
          className="block h-full origin-right rounded-full bg-[var(--mj-pink,var(--color-orange-500))]"
          style={{ transform: 'scaleX(0)' }}
        />
      </span>
      <div className="h-full flex items-center justify-between gap-2 px-3.5 md:px-7 lg:px-9">
        {/* Logo — right side (RTL) */}
        <Link
          href="/"
          aria-label="أبو سفيان — الصفحة الرئيسية"
          className="flex items-center min-w-0 flex-1 md:flex-initial px-1.5 py-1 md:px-2"
        >
          <BrandLogo image={brandImage} imageDark={brandImageDark} />
        </Link>

        {/* Nav links — center */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'whitespace-nowrap px-2.5 py-2 text-[13px] lg:px-3.5 lg:text-sm rounded-md transition-colors duration-150',
                item.isActive
                  ? 'text-text-primary bg-[var(--color-surface-glass)]'
                  : 'text-text-secondary hover:text-accent'
              )}
              aria-current={item.isActive ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Actions — left side */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0 min-w-0">
          {/* Notifications */}
          {mounted && isAuthenticated && <NotificationBell />}

          {/* Auth */}
          {mounted && isAuthenticated && <UserMenu userName={userName} userAvatar={userAvatar} />}
          {mounted && !isAuthenticated && !isLoadingAuth && (
            <div className="hidden md:flex items-center gap-1.5">
              <ThemeToggle />
              <Button variant="primary" size="sm" onClick={onLoginClick} icon={<LogIn size={16} />}>
                تسجيل الدخول
              </Button>
            </div>
          )}

          {/* Mobile hamburger */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onMobileMenuToggle}
            className="md:hidden"
            aria-label="القائمة"
          >
            <Menu size={20} />
          </Button>
        </div>
      </div>
    </header>
  );
}

export { Header };
