import { isApiError } from '@/lib/api-client';

const FALLBACK = 'An unexpected error occurred. Please try again.';

function providerMessage(details: unknown): string | null {
  if (typeof details !== 'object' || details === null) return null;
  const message = (details as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) {
    const text = message.find((m): m is string => typeof m === 'string');
    if (text) return text;
    const nested = message.find(
      (m): m is { message: string } =>
        typeof m === 'object' &&
        m !== null &&
        typeof (m as { message?: unknown }).message === 'string',
    );
    if (nested) return nested.message;
  }
  return null;
}

/**
 * Message for a failed `POST /api/phone-numbers`. The route wraps provider
 * (Vapi/Twilio) errors as `{ error, details }`; prefer the provider detail
 * because it says what is actually wrong with the credentials or number.
 */
export function describeConnectError(error: unknown): string {
  if (isApiError(error)) {
    const details = (error.body as { details?: unknown } | undefined)?.details;
    return providerMessage(details) ?? error.message ?? FALLBACK;
  }
  return error instanceof Error && error.message ? error.message : FALLBACK;
}
