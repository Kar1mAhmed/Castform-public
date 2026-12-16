'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import type { User } from 'next-auth';
import { ChevronsUpDown, LogOut, UserRound } from 'lucide-react';

import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface UserDropdownProps {
  user: User | undefined;
  isCollapsed: boolean;
}

const itemClass =
  'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted';

/** Signed-in user button at the bottom of the sidebar, opening a small account menu. */
export default function UserDropdown({ user, isCollapsed }: UserDropdownProps) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const menu = containerRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    menu?.focus();

    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const items = Array.from(containerRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
        items[(next + items.length) % items.length]?.focus();
        event.preventDefault();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const handleSignOut = () => {
    setSigningOut(true);
    void signOut({ callbackUrl: '/' });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={isCollapsed ? `Account menu for ${user.name ?? user.email}` : undefined}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-muted',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          open && 'bg-muted',
          isCollapsed && 'justify-center',
        )}
      >
        <Avatar name={user.name ?? user.email} src={user.image} size="md" />
        {!isCollapsed && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          </>
        )}
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Account"
          className={cn(
            'absolute bottom-full z-50 mb-2 min-w-[13rem] animate-pop-in rounded-lg border bg-popover p-1 shadow-lg',
            isCollapsed ? 'left-0' : 'inset-x-0',
          )}
        >
          <Link href="/profile" role="menuitem" tabIndex={-1} className={itemClass} onClick={() => setOpen(false)}>
            <UserRound className="h-4 w-4 text-muted-foreground" aria-hidden />
            Profile
          </Link>
          <div role="separator" className="-mx-1 my-1 h-px bg-border" />
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={itemClass}
            disabled={signingOut}
            onClick={handleSignOut}
          >
            <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  );
}
