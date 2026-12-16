import type { NextRequest } from 'next/server';
import { errorResponse } from './response';

type RouteContext<P> = { params: Promise<P> };

/**
 * Wraps a route handler so that any thrown `AppError` (or unexpected error)
 * becomes a consistent JSON error response.
 *
 * @example
 * export const GET = handle(async (req) => {
 *   const { accountId } = await requireContext(req);
 *   return ok(await agentService.list(accountId));
 * });
 */
export function handle<P = Record<string, string>>(
  fn: (req: NextRequest, ctx: RouteContext<P>) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
