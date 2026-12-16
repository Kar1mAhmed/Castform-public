const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export function formatUsd(amount: number): string {
  return usd.format(amount);
}

/** Subscription statuses that can be cancelled from the admin panel. */
export function isCancellable(status: string | null): boolean {
  return status === 'active' || status === 'trialing';
}
