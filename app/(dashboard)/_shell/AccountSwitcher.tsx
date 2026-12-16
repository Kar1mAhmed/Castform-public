'use client';

import { Avatar } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectLabel, SelectGroup, SelectTrigger } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { contextValueFor, useActiveContext } from '@/components/providers/ContextProvider';
import { cn } from '@/lib/utils';

/**
 * Shows which account (your own or a team you belong to) the dashboard is
 * working in, and lets you switch when you have access to more than one.
 */
export function AccountSwitcher({ collapsed = false }: { collapsed?: boolean }) {
  const { activeContext, activeAccount, accessibleAccounts, isLoading, switchContext } = useActiveContext();

  if (isLoading && !activeAccount) {
    return <Skeleton className={cn('h-12', collapsed ? 'mx-auto w-10' : 'w-full')} />;
  }
  if (!activeAccount) return null;

  const label = activeAccount.isOwner ? 'Your account' : `${activeAccount.name}’s team`;
  const canSwitch = accessibleAccounts.length > 1;

  const summary = (
    <span className="flex min-w-0 items-center gap-2.5">
      <Avatar name={activeAccount.name} src={activeAccount.image} size="sm" />
      {!collapsed && (
        <span className="min-w-0 text-left leading-tight">
          <span className="block truncate text-sm font-semibold text-foreground">{activeAccount.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{label}</span>
        </span>
      )}
    </span>
  );

  if (!canSwitch) {
    return (
      <div className={cn('flex h-12 items-center rounded-lg px-2', collapsed && 'justify-center px-0')} title={collapsed ? activeAccount.name : undefined}>
        {summary}
      </div>
    );
  }

  return (
    <Select value={activeContext} onValueChange={switchContext}>
      <SelectTrigger
        aria-label={`Account: ${activeAccount.name}. Switch account`}
        title={collapsed ? activeAccount.name : undefined}
        className={cn(
          'h-12 border-transparent bg-transparent px-2 shadow-none hover:border-border hover:bg-muted [&>span]:flex',
          collapsed && 'justify-center px-0 [&>svg]:hidden',
        )}
      >
        {summary}
      </SelectTrigger>
      <SelectContent align="start" className="min-w-[15rem]">
        <SelectGroup>
          <SelectLabel>Switch account</SelectLabel>
          {accessibleAccounts.map((account) => (
            <SelectItem key={account.id} value={contextValueFor(account)}>
              <span className="flex items-center gap-2">
                <Avatar name={account.name} src={account.image} size="sm" />
                <span className="leading-tight">
                  <span className="block">{account.name}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {account.isOwner ? 'Your account' : 'Team account'}
                  </span>
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
