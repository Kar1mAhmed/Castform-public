'use client';

import { useEffect, useState } from 'react';
import type { User } from 'next-auth';

import { ContextProvider } from '@/components/providers/ContextProvider';
import { cn } from '@/lib/utils';
import { MobileNav } from './_shell/MobileNav';
import { DesktopSidebar } from './_shell/Sidebar';

const COLLAPSED_KEY = 'sidebarCollapsed';

/**
 * Dashboard chrome: collapsible sidebar on desktop, top bar + drawer on mobile.
 * Pages render inside <main>; they own their own width and headings (see PageHeader).
 */
export default function DashboardClientLayout({ user, children }: { user: User | null; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSED_KEY) === 'true');
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((value) => {
      localStorage.setItem(COLLAPSED_KEY, String(!value));
      return !value;
    });
  };

  return (
    <ContextProvider>
      <div className="min-h-dvh bg-background">
        <DesktopSidebar user={user} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
        <MobileNav user={user} />
        <div className={cn('transition-[padding] duration-200', collapsed ? 'md:pl-[4.5rem]' : 'md:pl-64')}>
          <main id="main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8">
            {children}
          </main>
        </div>
      </div>
    </ContextProvider>
  );
}
