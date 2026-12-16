'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle, ChevronDown } from 'lucide-react';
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
          result.success
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
        )}
      >
        <div className="flex-1">
          <div className="font-medium">{result.contactName}</div>
          <div className="text-gray-600 dark:text-gray-400">{result.contactPhone}</div>
        </div>
        <div className="flex items-center gap-2">
          {result.success ? (
            <>
              <CheckCircle className="h-4 w-4 text-green-500" aria-hidden="true" />
              <span>Success</span>
            </>
          ) : (
            <>
              <AlertCircle className="h-4 w-4 text-red-500" aria-hidden="true" />
              <span>Failed</span>
              {result.error && (
                <button
                  type="button"
                  onClick={() => setShowError((open) => !open)}
                  className="rounded-full p-1 hover:bg-black/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:hover:bg-white/10"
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
          className="mt-1 rounded-b-lg bg-red-100 p-2 text-xs text-red-700 dark:bg-red-900/30 dark:text-red-300"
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
      <div
        className={cn(
          'flex items-start gap-2 rounded-lg border p-3',
          result.success
            ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20'
            : 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20',
        )}
      >
        {result.success ? (
          <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-500" aria-hidden="true" />
        ) : (
          <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" aria-hidden="true" />
        )}
        <div className="flex-1 text-sm">
          <p
            className={cn(
              'font-medium',
              result.success
                ? 'text-green-700 dark:text-green-400'
                : 'text-red-700 dark:text-red-400',
            )}
          >
            Batch Call Results
          </p>
          <p className="mt-1 text-xs text-gray-700 dark:text-gray-300">
            {result.successfulCalls} successful out of {result.totalContacts} contacts
            {result.failedCalls > 0 && ` · ${result.failedCalls} failed`}
          </p>
        </div>
      </div>

      {result.contactResults?.length > 0 && (
        <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-700">
          <p className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">
            Individual Results
          </p>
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
