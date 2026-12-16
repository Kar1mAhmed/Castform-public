'use client';

import { Button, type ButtonProps } from '@/components/ui/button';
import type { AuthMode } from '@/components/auth/AuthModal';
import { useAuthDialog } from './AuthDialogProvider';

interface AuthButtonProps extends Omit<ButtonProps, 'onClick'> {
  mode: AuthMode;
}

/** A Button that opens the landing page's auth dialog in the given mode. */
export function AuthButton({ mode, ...props }: AuthButtonProps) {
  const openAuth = useAuthDialog();
  return <Button type="button" onClick={() => openAuth(mode)} {...props} />;
}
