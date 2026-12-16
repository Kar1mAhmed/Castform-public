'use client';

import { useCallback, useEffect, useState } from 'react';
import { isApiError } from '@/lib/api-client';
import { adminApi, type AdminCredentials, type AdminOverview } from '../api';

const STORAGE_KEY = 'admin_session';
const SESSION_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

interface StoredSession extends AdminCredentials {
  timestamp: number;
}

function readSession(): AdminCredentials | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Partial<StoredSession>;
    if (
      session.username &&
      session.password &&
      session.timestamp &&
      Date.now() - session.timestamp < SESSION_TTL_MS
    ) {
      return { username: session.username, password: session.password };
    }
  } catch {
    // Corrupt entry: fall through and clear it.
  }
  localStorage.removeItem(STORAGE_KEY);
  return null;
}

function writeSession(credentials: AdminCredentials) {
  const session: StoredSession = { ...credentials, timestamp: Date.now() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

/**
 * Admin Basic-auth session (persisted for 3 days, as before) and the
 * users/stats overview it unlocks.
 */
export function useAdminSession() {
  const [credentials, setCredentials] = useState<AdminCredentials | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  const refresh = useCallback(async (creds: AdminCredentials) => {
    setOverview(await adminApi.overview(creds));
  }, []);

  // Restore a saved session on mount.
  useEffect(() => {
    const saved = readSession();
    if (!saved) {
      setIsRestoring(false);
      return;
    }
    setCredentials(saved);
    refresh(saved)
      .catch(() => undefined)
      .finally(() => setIsRestoring(false));
  }, [refresh]);

  /** Resolves `null` on success, or an error message. */
  const login = useCallback(async (creds: AdminCredentials): Promise<string | null> => {
    try {
      setOverview(await adminApi.overview(creds));
      setCredentials(creds);
      writeSession(creds);
      return null;
    } catch (error) {
      return isApiError(error) && error.status === 401
        ? 'Invalid username or password'
        : 'Authentication failed';
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setCredentials(null);
    setOverview(null);
  }, []);

  const cancelSubscription = useCallback(
    async (userId: string) => {
      if (!credentials) return;
      await adminApi.cancelSubscription(credentials, userId);
      // Refresh to pick up the updated Stripe status.
      await refresh(credentials).catch(() => undefined);
    },
    [credentials, refresh],
  );

  return {
    isAuthenticated: !!credentials && !!overview,
    isRestoring,
    overview,
    login,
    logout,
    cancelSubscription,
  };
}
