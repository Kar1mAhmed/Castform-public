'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, KeyRound, Loader2, XCircle } from 'lucide-react';

import { AuthShell } from '@/components/auth/AuthShell';
import { PASSWORD_HINT, PasswordInput, validatePassword } from '@/components/auth/PasswordInput';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';

const REDIRECT_DELAY_MS = 3000;

function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');

    const nextErrors: typeof errors = {};
    const passwordError = validatePassword(password);
    if (passwordError) nextErrors.password = passwordError;
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords don’t match.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (response.ok) {
        setDone(true);
        setTimeout(() => router.push('/'), REDIRECT_DELAY_MS);
      } else {
        setFormError(data.error || 'Couldn’t reset your password. Request a new link and try again.');
      }
    } catch {
      setFormError('Couldn’t reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell
        icon={CheckCircle2}
        tone="success"
        title="Password updated"
        description="You can now sign in with your new password. Taking you to sign in…"
      >
        <Button asChild className="w-full">
          <Link href="/">Sign in now</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      icon={KeyRound}
      title="Choose a new password"
      description="Pick something you haven’t used for Castform before."
      footer={
        <Link href="/" className="font-semibold text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && <Alert variant="destructive" title={formError} />}
        <Field label="New password" hint={PASSWORD_HINT} error={errors.password}>
          <PasswordInput
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
        </Field>
        <Field label="Confirm new password" error={errors.confirmPassword}>
          <PasswordInput
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" className="w-full" loading={loading}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}

function ResetPasswordContent() {
  const token = useSearchParams().get('token');

  if (!token) {
    return (
      <AuthShell
        icon={XCircle}
        tone="destructive"
        title="This reset link doesn’t work"
        description="It’s incomplete or has expired. Request a new password reset link and open it from your email."
      >
        <Button asChild variant="outline" className="w-full">
          <Link href="/">Back to Castform</Link>
        </Button>
      </AuthShell>
    );
  }

  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthShell icon={Loader2} spinIcon tone="neutral" title="Loading…" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
