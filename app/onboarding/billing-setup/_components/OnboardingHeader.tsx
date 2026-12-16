'use client';

import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';

export function OnboardingHeader() {
  return (
    <header className="border-b bg-card">
      <div className="container flex h-16 items-center justify-between">
        <Logo priority />
        <Button variant="ghost" size="sm" onClick={() => signOut({ callbackUrl: '/' })}>
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </header>
  );
}
