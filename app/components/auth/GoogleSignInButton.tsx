'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';

import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { GoogleIcon } from './GoogleIcon';

interface GoogleSignInButtonProps extends Omit<ButtonProps, 'onClick' | 'children'> {
  label?: string;
  callbackUrl?: string;
}

/** Starts the Google OAuth flow. Shows a spinner while redirecting. */
export function GoogleSignInButton({
  label = 'Continue with Google',
  callbackUrl = '/dashboard',
  variant = 'outline',
  className,
  ...props
}: GoogleSignInButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await signIn('google', { callbackUrl });
    } catch {
      toast.error('Could not reach Google. Check your connection and try again.');
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      loading={loading}
      onClick={handleClick}
      className={cn('w-full', className)}
      {...props}
    >
      {!loading && <GoogleIcon />}
      {label}
    </Button>
  );
}
