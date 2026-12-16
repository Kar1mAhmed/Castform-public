import { RotateCw } from 'lucide-react';
import { Alert, Button } from '@/components/ui';

export interface ErrorStateProps {
  title?: string;
  message?: string | null;
  /** Shows a "Try again" button when provided. */
  onRetry?: () => void;
  className?: string;
}

/** Load error for a page section: a destructive Alert with an optional retry button. */
export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  const hasBody = !!message || !!onRetry;
  return (
    <Alert variant="destructive" title={title} className={className}>
      {hasBody && (
        <>
          {message && <p>{message}</p>}
          {onRetry && (
            <Button variant="outline" size="sm" className="mt-3" onClick={onRetry}>
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          )}
        </>
      )}
    </Alert>
  );
}
