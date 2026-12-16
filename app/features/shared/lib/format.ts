/** `m:ss` for a duration in seconds, `N/A` when unknown. */
export function formatDuration(seconds?: number | null): string {
  if (!seconds) return 'N/A';
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.round(seconds % 60);
  return `${minutes}:${remaining.toString().padStart(2, '0')}`;
}

/** Dollar amount with two decimals (`$0.00` when unknown). */
export function formatDollars(amount?: number | null): string {
  if (!amount) return '$0.00';
  return `$${amount.toFixed(2)}`;
}

/** Amount stored in cents, as dollars. */
export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

/** `customer-ended-call` → `Customer Ended Call`. */
export function humanize(value?: string | null): string {
  if (!value) return '-';
  return value.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}
