'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';

import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/button';

/** Auth.js error codes mapped to what happened and what to do next. */
const errorMessages: Record<string, string> = {
  Configuration: 'Sign-in isn’t configured correctly on our side. Contact support so we can fix it.',
  AccessDenied: 'This account isn’t allowed to sign in. If you think that’s wrong, contact support.',
  Verification: 'This sign-in link has expired or was already used. Request a new one and try again.',
  OAuthSignin: 'We couldn’t start Google sign-in. Try again in a moment.',
  OAuthCallback: 'Google didn’t confirm your account. Try signing in again.',
  OAuthCreateAccount: 'We couldn’t create an account from your Google profile. Try again in a moment.',
  EmailCreateAccount: 'We couldn’t create an account with that email. Try a different one.',
  Callback: 'We couldn’t finish signing you in. Try again.',
  InvalidCredentials: 'That username and password don’t match. Check them and try again.',
};

const fallbackMessage = 'Something went wrong while signing you in. Try again.';

function AuthErrorContent() {
  const error = useSearchParams().get('error');
  const message = (error && errorMessages[error]) || fallbackMessage;

  return (
    <AuthShell
      icon={AlertCircle}
      tone="destructive"
      title="Couldn’t sign you in"
      description={message}
      footer={
        error ? (
          <>
            Error code: <code className="font-semibold text-foreground">{error}</code>
          </>
        ) : undefined
      }
    >
      <Button asChild className="w-full">
        <Link href="/">Back to sign in</Link>
      </Button>
    </AuthShell>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<AuthShell icon={Loader2} spinIcon tone="neutral" title="Loading…" />}>
      <AuthErrorContent />
    </Suspense>
  );
}
