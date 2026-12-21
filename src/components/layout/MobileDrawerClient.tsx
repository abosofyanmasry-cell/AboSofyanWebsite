// ============================================================
// MobileDrawerClient — Wires the MobileDrawer with live auth state
// ============================================================

'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAuthUIStore } from '@/store/auth-ui';
import { NAV_LINKS } from '@/lib/constants';
import { MobileDrawer } from './MobileDrawer';
import { useGamesHref } from './GamesHeaderButton';

interface MobileDrawerClientProps {
  isOpen: boolean;
  onClose: () => void;
  brandImage?: string;
}

export function MobileDrawerClient({ isOpen, onClose, brandImage }: MobileDrawerClientProps) {
  const { data: session, status } = useSession();
  const { openLoginModal } = useAuthUIStore();
  const pathname = usePathname();

  const isAuthenticated = status === 'authenticated';
  const gamesHref = useGamesHref();
  const navItems = isAuthenticated && gamesHref ? [...NAV_LINKS, { label: 'ألعاب', href: gamesHref }] : NAV_LINKS;

  return (
    <MobileDrawer
      isOpen={isOpen}
      onClose={onClose}
      navItems={navItems}
      isAuthenticated={isAuthenticated}
      onLoginClick={() => openLoginModal()}
      activePath={pathname}
      userName={session?.user?.name}
      userAvatar={session?.user?.avatar}
      brandImage={brandImage}
    />
  );
}
