'use client';

import Image from 'next/image';
import Link from 'next/link';

import { Logo } from '@/components/ui/logo';
import { useOrganizationLogo } from '@/hooks/useOrganizationLogo';
import { cn } from '@/lib/utils';

/** Organization logo when one is uploaded, otherwise the Castform logo. */
export function BrandMark({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  const { logoUrl } = useOrganizationLogo();
  return (
    <Link
      href="/dashboard"
      aria-label="Dashboard home"
      className={cn('flex h-9 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt="Organization logo"
          width={collapsed ? 36 : 140}
          height={36}
          unoptimized
          className={cn('h-9 object-contain object-left', collapsed ? 'w-9' : 'w-auto max-w-[10rem]')}
        />
      ) : (
        <Logo variant={collapsed ? 'mark' : 'full'} priority />
      )}
    </Link>
  );
}
