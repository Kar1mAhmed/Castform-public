import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

/** Centered spinner with a caption, for whole-section loading. */
export function LoadingBlock({
  label = 'Loading…',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground',
        className,
      )}
    >
      <Spinner size="lg" label={null} />
      <span>{label}</span>
    </div>
  );
}
