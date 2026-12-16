'use client';

import type { User } from 'next-auth';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

import UserProfile from '@/components/dashboard/UserProfile';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AccountSwitcher } from './AccountSwitcher';
import { BrandMark } from './BrandMark';
import { SidebarNav } from './SidebarNav';

interface SidebarContentProps {
  user: User | null;
  collapsed?: boolean;
  onNavigate?: () => void;
}

/** Brand, account switcher, navigation and user menu. Shared by the desktop sidebar and mobile drawer. */
export function SidebarContent({ user, collapsed = false, onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 shrink-0 items-center px-5', collapsed && 'justify-center px-0')}>
        <BrandMark collapsed={collapsed} />
      </div>
      <div className={cn('px-3 pb-1', collapsed && 'px-2')}>
        <AccountSwitcher collapsed={collapsed} />
      </div>
      <SidebarNav collapsed={collapsed} onNavigate={onNavigate} />
      <div className={cn('border-t p-3', collapsed && 'px-2')}>
        <UserProfile user={user} isCollapsed={collapsed} />
      </div>
    </div>
  );
}

interface DesktopSidebarProps {
  user: User | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function DesktopSidebar({ user, collapsed, onToggleCollapsed }: DesktopSidebarProps) {
  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-30 hidden border-r bg-card transition-[width] duration-200 md:block',
        collapsed ? 'w-[4.5rem]' : 'w-64',
      )}
    >
      <SidebarContent user={user} collapsed={collapsed} />
      <Button
        variant="outline"
        size="icon-sm"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-pressed={collapsed}
        className="absolute -right-4 top-5 h-8 w-8 rounded-full bg-card text-muted-foreground shadow-sm"
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
      </Button>
    </aside>
  );
}
