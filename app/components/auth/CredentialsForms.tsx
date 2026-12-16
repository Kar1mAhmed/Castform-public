'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PASSWORD_HINT, PasswordInput, validatePassword } from './PasswordInput';

type FieldErrors = Partial<Record<'name' | 'username' | 'password' | 'confirmPassword', string>>;

interface SignupResponse {
  message?: string;
  error?: string;
  details?: Array<{ message: string; path: (string | number)[] }>;
}

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await signIn('credentials', { username, password, redirect: false });
      if (result?.error) {
        setError('That username and password don’t match. Check them and try again.');
        return;
      }
      onSuccess();
    } catch {
      setError('Couldn’t reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && <Alert variant="destructive" title={error} />}
      <Field label="Username">
        <Input
          name="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoFocus
        />
      </Field>
      <Field label="Password">
        <PasswordInput
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </Field>
      <Button type="submit" className="w-full" loading={loading} disabled={!username || !password}>
        Sign in
      </Button>
    </form>
  );
}

export function SignupForm({ onCreated }: { onCreated: (username: string) => void }) {
  const [values, setValues] = useState({ name: '', username: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!values.name.trim()) next.name = 'Enter your name.';
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(values.username)) {
      next.username = 'Use 3–50 letters, numbers or underscores.';
    }
    const passwordError = validatePassword(values.password);
    if (passwordError) next.password = passwordError;
    if (values.confirmPassword !== values.password) next.confirmPassword = 'Passwords don’t match.';
    return next;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    const clientErrors = validate();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setLoading(true);
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: values.name, username: values.username, password: values.password }),
      });
      const data = (await response.json()) as SignupResponse;

      if (response.ok) {
        toast.success(data.message || 'Account created. Sign in to continue.');
        onCreated(values.username);
        return;
      }

      if (data.details?.length) {
        const serverErrors: FieldErrors = {};
        for (const detail of data.details) {
          const key = detail.path[0] as keyof FieldErrors;
          if (key && !serverErrors[key]) serverErrors[key] = detail.message;
        }
        setErrors(serverErrors);
      } else {
        setFormError(data.error || 'Couldn’t create your account. Try again.');
      }
    } catch {
      setFormError('Couldn’t reach the server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError && <Alert variant="destructive" title={formError} />}
      <Field label="Full name" error={errors.name}>
        <Input name="name" autoComplete="name" value={values.name} onChange={update('name')} autoFocus />
      </Field>
      <Field label="Username" error={errors.username}>
        <Input name="username" autoComplete="username" value={values.username} onChange={update('username')} />
      </Field>
      <Field label="Password" error={errors.password} hint={PASSWORD_HINT}>
        <PasswordInput
          name="password"
          autoComplete="new-password"
          value={values.password}
          onChange={update('password')}
        />
      </Field>
      <Field label="Confirm password" error={errors.confirmPassword}>
        <PasswordInput
          name="confirmPassword"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={update('confirmPassword')}
        />
      </Field>
      <Button type="submit" className="w-full" loading={loading}>
        Create account
      </Button>
    </form>
  );
}
