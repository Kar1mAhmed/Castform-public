'use client';

import { Toaster as SonnerToaster } from 'sonner';

/** App-wide toast outlet, mounted once in the root layout. */
export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      richColors
      closeButton
      theme="system"
      toastOptions={{ style: { fontFamily: 'var(--font-sans)' } }}
    />
  );
}
