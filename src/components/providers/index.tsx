// ============================================================
// Combined Providers — Wraps Auth + Query providers
// ============================================================

'use client';

import { AuthProvider } from './AuthProvider';
import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './ThemeProvider';
import { PresenceHeartbeat } from './PresenceHeartbeat';
import { ImpersonationBanner } from './ImpersonationBanner';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryProvider>
          <PresenceHeartbeat />
          <ImpersonationBanner />
          {children}
        </QueryProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
