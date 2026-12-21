// ============================================================
// HeaderClient — Wires the pure Header with live state
// ============================================================

'use client';

import React, { useEffect, useState } from 'react';
import { useAuthUIStore } from '@/store/auth-ui';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { NAV_LINKS } from '@/lib/constants';
import { Header } from './Header';
import { MobileDrawerClient } from './MobileDrawerClient';
import { useTheme } from '@/components/providers/ThemeProvider';

export function HeaderClient({ brandImage, brandImageDark }: { brandImage?: string; brandImageDark?: string }) {
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const { theme } = useTheme();
  const pathname = usePathname();
  const { openLoginModal } = useAuthUIStore();
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Enrich nav items with active state
  const navItems = NAV_LINKS.map((item) => ({
    ...item,
    // الصفحات الفرعية (مثل /courses/slug) تفعّل رابط قسمها كمان
    isActive: item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`),
  }));

  const handleMobileMenuToggle = () => {
    setIsMobileDrawerOpen((prev) => !prev);
  };

  return (
    <>
      <Header
        navItems={navItems}
        isAuthenticated={status === 'authenticated'}
        isLoadingAuth={status === 'loading'}
        userName={session?.user?.name}
        userAvatar={session?.user?.avatar}
        brandImage={brandImage}
        brandImageDark={brandImageDark}
        onLoginClick={openLoginModal}
        onMobileMenuToggle={handleMobileMenuToggle}
      />
      <MobileDrawerClient
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        brandImage={mounted && theme === 'dark' ? brandImageDark || brandImage : brandImage}
      />
    </>
  );
}
