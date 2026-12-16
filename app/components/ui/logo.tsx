import Image from 'next/image';

import { cn } from '@/lib/utils';

export interface LogoProps {
  /** `full` = mark + wordmark, `mark` = icon only. */
  variant?: 'full' | 'mark';
  className?: string;
  /** Preload the image (use for above-the-fold placements). */
  priority?: boolean;
}

/**
 * Castform brand logo. The wordmark is set in the UI typeface so it adapts to
 * light and dark surfaces; the mark is the brand-blue PNG from /public/brand.
 */
export function Logo({ variant = 'full', className, priority }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <Image
        src="/brand/castform-mark.png"
        alt={variant === 'mark' ? 'Castform' : ''}
        width={85}
        height={112}
        priority={priority}
        className="h-7 w-auto"
      />
      {variant === 'full' && (
        <span className="text-[1.15rem] font-extrabold tracking-[-0.03em] text-foreground">Castform</span>
      )}
    </span>
  );
}
