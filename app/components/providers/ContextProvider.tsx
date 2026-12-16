'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import type { AccessibleAccount } from '@/lib/types';
import { useApiClient } from '@/lib/api-client';

/**
 * Active account ("context") for the dashboard.
 *
 * A user works either in their own account (`'personal'`) or in a team
 * account they were invited to (`'team:<ownerId>'`). The choice is persisted
 * in localStorage under `activeContext` and sent to the API by useApiClient.
 */
export const PERSONAL_CONTEXT = 'personal';
const STORAGE_KEY = 'activeContext';

interface ContextState {
  /** `'personal'` or `'team:<ownerId>'`. */
  activeContext: string;
  activeAccount: AccessibleAccount | null;
  accessibleAccounts: AccessibleAccount[];
  isLoading: boolean;
  switchContext: (contextValue: string) => void;
  refreshAccounts: () => Promise<void>;
}

const ContextContext = createContext<ContextState | undefined>(undefined);

export function useActiveContext() {
  const context = useContext(ContextContext);
  if (context === undefined) {
    throw new Error('useActiveContext must be used within a ContextProvider');
  }
  return context;
}

/** The context value that selects a given account. */
export function contextValueFor(account: AccessibleAccount) {
  return account.isOwner ? PERSONAL_CONTEXT : `team:${account.id}`;
}

function findAccount(accounts: AccessibleAccount[], contextValue: string) {
  if (contextValue === PERSONAL_CONTEXT) return accounts.find((account) => account.isOwner);
  if (contextValue.startsWith('team:')) {
    const ownerId = contextValue.slice('team:'.length);
    return accounts.find((account) => account.id === ownerId);
  }
  return undefined;
}

export function ContextProvider({ children }: { children: ReactNode }) {
  const [activeContext, setActiveContext] = useState<string>(PERSONAL_CONTEXT);
  const [accessibleAccounts, setAccessibleAccounts] = useState<AccessibleAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { get } = useApiClient();

  const refreshAccounts = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await get('/api/team/accessible-accounts');
      if (response.ok) {
        const data = (await response.json()) as { accounts: AccessibleAccount[] };
        setAccessibleAccounts(data.accounts);
      }
    } catch {
      toast.error('Couldn’t load your accounts. Reload the page to try again.');
    } finally {
      setIsLoading(false);
    }
    // `get` is recreated on every render by useApiClient; the request itself never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restore the saved context, then load the accounts the user can access.
  useEffect(() => {
    setActiveContext(localStorage.getItem(STORAGE_KEY) || PERSONAL_CONTEXT);
    void refreshAccounts();
  }, [refreshAccounts]);

  // Fall back to the personal account if the saved team is no longer accessible.
  useEffect(() => {
    if (accessibleAccounts.length === 0 || activeContext === PERSONAL_CONTEXT) return;
    if (!findAccount(accessibleAccounts, activeContext)) {
      setActiveContext(PERSONAL_CONTEXT);
      localStorage.setItem(STORAGE_KEY, PERSONAL_CONTEXT);
    }
  }, [activeContext, accessibleAccounts]);

  const activeAccount = useMemo(
    () => findAccount(accessibleAccounts, activeContext) ?? accessibleAccounts[0] ?? null,
    [accessibleAccounts, activeContext],
  );

  const switchContext = useCallback(
    (contextValue: string) => {
      setActiveContext(contextValue);
      localStorage.setItem(STORAGE_KEY, contextValue);
      const account = findAccount(accessibleAccounts, contextValue);
      toast.success(account ? `Switched to ${account.name}’s account` : 'Switched account');
    },
    [accessibleAccounts],
  );

  const value = useMemo<ContextState>(
    () => ({ activeContext, activeAccount, accessibleAccounts, isLoading, switchContext, refreshAccounts }),
    [activeContext, activeAccount, accessibleAccounts, isLoading, switchContext, refreshAccounts],
  );

  return <ContextContext.Provider value={value}>{children}</ContextContext.Provider>;
}
