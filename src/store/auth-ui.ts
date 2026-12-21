// ============================================================
// Auth UI Store — Controls LoginModal open/close state
// ============================================================

'use client';

import { create } from 'zustand';

interface AuthUIStore {
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
}

export const useAuthUIStore = create<AuthUIStore>((set) => ({
  isLoginModalOpen: false,
  openLoginModal: () => set({ isLoginModalOpen: true }),
  closeLoginModal: () => set({ isLoginModalOpen: false }),
}));
