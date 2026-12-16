'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

import AuthModal, { type AuthMode } from '@/components/auth/AuthModal';

const AuthDialogContext = createContext<((mode: AuthMode) => void) | null>(null);

/** Returns `openAuth(mode)` to show the sign-in / sign-up dialog from any landing section. */
export function useAuthDialog() {
  const open = useContext(AuthDialogContext);
  if (!open) throw new Error('useAuthDialog must be used inside <AuthDialogProvider>');
  return open;
}

/**
 * Owns the single AuthModal instance for the landing page and sends signed-in
 * visitors to the dashboard.
 */
export function AuthDialogProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AuthMode | null>(null);
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  const openAuth = useCallback((next: AuthMode) => setMode(next), []);

  return (
    <AuthDialogContext.Provider value={openAuth}>
      {children}
      <AuthModal isOpen={mode !== null} initialMode={mode ?? 'login'} onClose={() => setMode(null)} />
    </AuthDialogContext.Provider>
  );
}
