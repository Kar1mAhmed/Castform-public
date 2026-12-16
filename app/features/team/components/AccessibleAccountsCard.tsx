import { LogIn, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AccessibleAccount } from '@/lib/types';
import { cn } from '@/lib/utils';
import { StatusPill } from '@/features/shared/ui';
import { contextValueFor } from '../lib/members';

interface AccessibleAccountsCardProps {
  accounts: AccessibleAccount[];
  activeContext: string;
  onSwitch: (contextValue: string) => void;
}

/** Accounts the user can act as; selecting one switches the active context. */
export function AccessibleAccountsCard({
  accounts,
  activeContext,
  onSwitch,
}: AccessibleAccountsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Users className="h-5 w-5" aria-hidden="true" />
          Accessible Accounts
        </CardTitle>
        <CardDescription>
          Select an account to switch to it and access its resources
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3">
          {accounts.map((account) => {
            const contextValue = contextValueFor(account);
            const isActive = activeContext === contextValue;
            return (
              <li key={account.id}>
                <button
                  type="button"
                  onClick={() => onSwitch(contextValue)}
                  aria-current={isActive ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg border p-3 text-left transition-colors',
                    'hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-gray-800',
                    isActive
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 dark:border-gray-700',
                  )}
                >
                  <span className="flex items-center gap-3">
                    {account.image && (
                      // eslint-disable-next-line @next/next/no-img-element -- remote avatar of unknown host
                      <img src={account.image} alt="" className="h-8 w-8 rounded-full" />
                    )}
                    <span>
                      <span className="block font-medium">{account.name}</span>
                      <span className="block text-sm text-gray-600 dark:text-gray-400">
                        {account.email}
                      </span>
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    <StatusPill tone={account.isOwner ? 'info' : 'neutral'}>
                      {account.isOwner ? 'Owner' : 'Member'}
                    </StatusPill>
                    {isActive ? (
                      <StatusPill tone="success">Active</StatusPill>
                    ) : (
                      <LogIn
                        className="h-4 w-4 text-gray-400"
                        aria-label="Switch to this account"
                      />
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
