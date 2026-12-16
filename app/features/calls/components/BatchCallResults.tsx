'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle, ChevronDown } from 'lucide-react';
import { Alert } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { BatchCallResult, ContactCallResult } from '../api';

function ContactResultRow({ result }: { result: ContactCallResult }) {
  const [showError, setShowError] = useState(false);
  const errorId = `batch-error-${result.contactId}`;

  return (
    <li>
      <div
        className={cn(
          'flex items-center justify-between rounded p-2 text-xs',
          result.success ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
        )}
      >
        <div className="flex-1">
          <div className="font-medium">{result.contactName}</div>
          <div className="text-muted-foreground">{result.contactPhone}</div>
        </div>
        <div className="flex items-center gap-2">
          {result.success ? (
            <>
              <CheckCircle className="h-4 w-4" aria-hidden="true" />
              <span>Success</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <span>Failed</span>
              {result.error && (
                <button
                  type="button"
                  onClick={() => setShowError((open) => !open)}
                  className="rounded-full p-1 hover:bg-foreground/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-expanded={showError}
                  aria-controls={errorId}
                  aria-label={`${showError ? 'Hide' : 'Show'} error for ${result.contactName}`}
                >
                  <ChevronDown
                    className={cn('h-4 w-4 transition-transform', showError && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {showError && result.error && (
        <div
          id={errorId}
          className="mt-1 rounded-b-lg bg-destructive/10 p-2 text-xs text-destructive"
        >
          <strong>Error:</strong> {result.error}
        </div>
      )}
    </li>
  );
}

/** Summary and per-contact outcome of a batch call. */
export function BatchCallResults({ result }: { result: BatchCallResult }) {
  return (
    <div className="space-y-4" aria-live="polite">
      <Alert
        variant={result.success ? 'success' : 'destructive'}
        title="Batch Call Results"
        role="status"
      >
        {result.successfulCalls} successful out of {result.totalContacts} contacts
        {result.failedCalls > 0 && ` · ${result.failedCalls} failed`}
      </Alert>

      {result.contactResults?.length > 0 && (
        <div className="rounded-lg bg-muted p-3">
          <p className="mb-3 text-sm font-medium text-foreground">Individual Results</p>
          <ul className="max-h-60 space-y-2 overflow-y-auto pr-2">
            {result.contactResults.map((contactResult) => (
              <ContactResultRow key={contactResult.contactId} result={contactResult} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
