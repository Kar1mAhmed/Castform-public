'use client';

import * as React from 'react';
import Image from 'next/image';

import { cn } from '@/lib/utils';

const sizes = { sm: 28, md: 36, lg: 44 } as const;

export interface AvatarProps {
  name?: string | null;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}

function initials(name?: string | null) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase() || '?';
}

/** User or account avatar: image when available, initials otherwise. */
export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const px = sizes[size];
  const [failed, setFailed] = React.useState(false);
  const showImage = src && !failed;
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-primary-soft font-semibold text-primary ring-1 ring-border',
        className,
      )}
      style={{ width: px, height: px, fontSize: px * 0.38 }}
    >
      {showImage ? (
        <Image
          src={src}
          alt={name ? `${name}` : 'Avatar'}
          width={px}
          height={px}
          unoptimized
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden={!!name}>{initials(name)}</span>
      )}
    </span>
  );
}
