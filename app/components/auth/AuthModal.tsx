'use client';

import { useEffect, useState } from 'react';

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Logo } from '@/components/ui/logo';
import { LoginForm, SignupForm } from './CredentialsForms';
import { GoogleSignInButton } from './GoogleSignInButton';

export type AuthMode = 'login' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: AuthMode;
}

const copy: Record<AuthMode, { title: string; description: string }> = {
  login: { title: 'Sign in to Castform', description: 'Use Google or your Castform username.' },
  signup: {
    title: 'Create your Castform account',
    description: 'Start with Google, or pick a username and password.',
  },
};

/** Sign-in / sign-up dialog: Google OAuth plus username + password credentials. */
export default function AuthModal({ isOpen, onClose, initialMode = 'login' }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  useEffect(() => {
    if (isOpen) setMode(initialMode);
  }, [isOpen, initialMode]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="sm">
        <DialogHeader className="items-start pt-7">
          <Logo variant="mark" className="mb-3" />
          <DialogTitle className="text-xl">{copy[mode].title}</DialogTitle>
          <DialogDescription>{copy[mode].description}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-5 pb-6">
          <GoogleSignInButton />
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or with a username
            <span className="h-px flex-1 bg-border" />
          </div>
          {mode === 'login' ? (
            <LoginForm onSuccess={() => window.location.assign('/dashboard')} />
          ) : (
            <SignupForm onCreated={() => setMode('login')} />
          )}
          <p className="text-center text-sm text-muted-foreground">
            {mode === 'login' ? 'New to Castform?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:underline"
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
