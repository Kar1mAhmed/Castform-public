'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useActiveContext, PERSONAL_CONTEXT } from '@/components/providers/ContextProvider';
import { cn } from '@/lib/utils';
import { isActivePath, navGroups } from './nav';

export function SidebarNav({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { activeContext, isLoading } = useActiveContext();
  const isPersonal = activeContext === PERSONAL_CONTEXT && !isLoading;

  return (
    <nav aria-label="Dashboard" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {navGroups.map((group, index) => {
        const items = group.items.filter((item) => !item.personalOnly || isPersonal);
        if (items.length === 0) return null;
        return (
          <div key={group.label ?? index}>
            {group.label &&
              (collapsed ? (
                <div aria-hidden className="mx-3 mb-2 h-px bg-border" />
              ) : (
                <p className="mb-1.5 px-3 text-xs font-semibold text-muted-foreground">{group.label}</p>
              ))}
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? item.name : undefined}
                      className={cn(
                        'group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        active
                          ? 'bg-primary-soft font-semibold text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      {active && (
                        <span aria-hidden className="absolute -left-3 top-1.5 h-6 w-1 rounded-r-full bg-primary" />
                      )}
                      <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                      <span className={cn(collapsed && 'sr-only')}>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
