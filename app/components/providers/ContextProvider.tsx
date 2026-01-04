'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { toast } from 'sonner';
import type { AccessibleAccount } from '@/lib/types';
import { useApiClient } from '@/lib/api-client';

interface ContextState {
  activeContext: string; // 'personal' or 'team:owner_id'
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

interface ContextProviderProps {
  children: ReactNode;
}

export function ContextProvider({ children }: ContextProviderProps) {
  const [activeContext, setActiveContext] = useState<string>('personal');
  const [activeAccount, setActiveAccount] = useState<AccessibleAccount | null>(null);
  const [accessibleAccounts, setAccessibleAccounts] = useState<AccessibleAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { get } = useApiClient();

  // Load accessible accounts
  const refreshAccounts = async () => {
    try {
      setIsLoading(true);
      const response = await get('/api/team/accessible-accounts');
      
      if (response.ok) {
        const data = await response.json() as { accounts: AccessibleAccount[] };
        setAccessibleAccounts(data.accounts);
        
        // Set active account based on current context
        const currentAccount = data.accounts.find(account => {
          if (activeContext === 'personal') {
            return account.isOwner;
          } else if (activeContext.startsWith('team:')) {
            const ownerId = activeContext.split(':')[1];
            return account.id === ownerId;
          }
          return false;
        });
        
        setActiveAccount(currentAccount || data.accounts[0] || null);
      }
    } catch (error) {
      console.error('Failed to load accessible accounts:', error);
      toast.error('Failed to load accessible accounts');
    } finally {
      setIsLoading(false);
    }
  };

  // Switch context
  const switchContext = (contextValue: string) => {
    setActiveContext(contextValue);
    
    // Update active account
    const newActiveAccount = accessibleAccounts.find(account => {
      if (contextValue === 'personal') {
        return account.isOwner;
      } else if (contextValue.startsWith('team:')) {
        const ownerId = contextValue.split(':')[1];
        return account.id === ownerId;
      }
      return false;
    });
    
    setActiveAccount(newActiveAccount || null);
    
    // Store in localStorage for persistence
    localStorage.setItem('activeContext', contextValue);
    
    // Show success message
    const accountName = newActiveAccount?.name || 'Unknown';
    toast.success(`Switched to ${accountName}'s account`);
  };

  // Load saved context on mount
  useEffect(() => {
    // Load saved context from localStorage or default to personal
    const savedContext = localStorage.getItem('activeContext');
    if (savedContext) {
      console.log('🔄 Loading saved context:', savedContext);
      setActiveContext(savedContext);
    } else {
      setActiveContext('personal');
    }
    refreshAccounts();
  }, []);

  // Update active account when context changes and validate access
  useEffect(() => {
    if (accessibleAccounts.length > 0) {
      const currentAccount = accessibleAccounts.find(account => {
        if (activeContext === 'personal') {
          return account.isOwner;
        } else if (activeContext.startsWith('team:')) {
          const ownerId = activeContext.split(':')[1];
          return account.id === ownerId;
        }
        return false;
      });
      
      // If the saved context is not accessible, reset to personal
      if (!currentAccount && activeContext !== 'personal') {
        console.log('⚠️ Saved context not accessible, resetting to personal:', activeContext);
        setActiveContext('personal');
        localStorage.setItem('activeContext', 'personal');
        
        // Find personal account
        const personalAccount = accessibleAccounts.find(account => account.isOwner);
        setActiveAccount(personalAccount || accessibleAccounts[0] || null);
      } else {
        setActiveAccount(currentAccount || accessibleAccounts[0] || null);
      }
    }
  }, [activeContext, accessibleAccounts]);

  const value: ContextState = {
    activeContext,
    activeAccount,
    accessibleAccounts,
    isLoading,
    switchContext,
    refreshAccounts
  };

  return (
    <ContextContext.Provider value={value}>
      {children}
    </ContextContext.Provider>
  );
}
