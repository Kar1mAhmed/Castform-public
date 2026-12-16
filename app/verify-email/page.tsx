'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/button';

type Status = { state: 'verifying' } | { state: 'verified' } | { state: 'failed'; message: string };

function VerifyEmailContent() {
  const token = useSearchParams().get('token');
  const [status, setStatus] = useState<Status>({ state: 'verifying' });

  useEffect(() => {
    if (!token) {
      setStatus({ state: 'failed', message: 'This link is missing its verification code. Open the link from your email again.' });
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
        const data = (await response.json()) as { message?: string; error?: string };
        if (cancelled) return;
        setStatus(
          response.ok
            ? { state: 'verified' }
            : { state: 'failed', message: data.error || 'This verification link is invalid or has expired.' },
        );
      } catch {
        if (!cancelled) {
          setStatus({ state: 'failed', message: 'Couldn’t reach the server. Check your connection and reload the page.' });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (status.state === 'verifying') {
    return <VerifyingState />;
  }

  if (status.state === 'verified') {
    return (
      <AuthShell
        icon={CheckCircle2}
        tone="success"
        title="Email verified"
        description="Your email address is confirmed. Sign in to continue setting up Castform."
      >
        <Button asChild className="w-full">
          <Link href="/">Continue to sign in</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell icon={XCircle} tone="destructive" title="Couldn’t verify your email" description={status.message}>
      <Button asChild variant="outline" className="w-full">
        <Link href="/">Back to Castform</Link>
      </Button>
    </AuthShell>
  );
}

function VerifyingState() {
  return (
    <AuthShell
      icon={Loader2}
      spinIcon
      tone="primary"
      title="Verifying your email"
      description="This only takes a moment."
    />
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<VerifyingState />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
