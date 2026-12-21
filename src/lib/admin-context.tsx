'use client';

import { createContext, useContext } from 'react';

interface AdminContextValue {
  unlocked: boolean;
}

export const AdminContext = createContext<AdminContextValue>({ unlocked: false });

export function useAdmin() {
  return useContext(AdminContext);
}
