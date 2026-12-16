import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { checkUserCallEligibility } from '@/server/services/billing.service';
import { ForbiddenError } from '@/server/http';

/**
 * Billing gate for anything that can incur Vapi usage (creating agents,
 * connecting numbers, placing calls).
 */

export interface EligibilityDetails {
  reason?: string;
  currentUsage: number;
  usageLimit: number;
  subscriptionStatus: string;
}

/** Thrown when the account may not make calls. Rendered by `withEligibilityErrors`. */
export class CallNotAllowedError extends ForbiddenError {
  constructor(
    message: string,
    public readonly eligibility: EligibilityDetails,
  ) {
    super(message, eligibility);
  }
}

/**
 * Throws `CallNotAllowedError` unless `accountId` has an active subscription
 * within its usage limits. `message` is the user-facing error; when omitted
 * the billing reason is used.
 */
export async function assertCanMakeCalls(accountId: string, message?: string): Promise<void> {
  const eligibility = await checkUserCallEligibility(accountId);
  if (eligibility.canMakeCall) return;
  throw new CallNotAllowedError(message ?? eligibility.reason ?? 'Calls are not allowed for this account', {
    reason: eligibility.reason,
    currentUsage: eligibility.currentUsage,
    usageLimit: eligibility.thresholdAmount,
    subscriptionStatus: eligibility.subscriptionStatus,
  });
}

type RouteFn<C> = (req: NextRequest, ctx: C) => Promise<Response>;

/**
 * Route wrapper (use inside `handle`) that renders `CallNotAllowedError` with
 * the billing fields at the top level of the body, which is the shape the UI
 * has always received: `{ error, reason, currentUsage, usageLimit, subscriptionStatus }`.
 */
export function withEligibilityErrors<C>(fn: RouteFn<C>): RouteFn<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      if (error instanceof CallNotAllowedError) {
        return NextResponse.json(
          { error: error.message, code: error.code, ...error.eligibility },
          { status: error.status },
        );
      }
      throw error;
    }
  };
}
