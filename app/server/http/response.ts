import { NextResponse } from 'next/server';
import { AppError } from './errors';
import { logger } from '../logger';

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function created<T>(data: T) {
  return NextResponse.json(data, { status: 201 });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

/**
 * Converts any thrown value into a JSON error response.
 *
 * The body keeps the `{ error: string }` shape the frontend already reads,
 * and adds `code` and (for validation errors) `details`.
 */
export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    const body: Record<string, unknown> = { error: error.message, code: error.code };
    if (error.details !== undefined) body.details = error.details;
    return NextResponse.json(body, { status: error.status });
  }
  logger.error('Unhandled error in route handler', error);
  return NextResponse.json({ error: 'Internal server error', code: 'internal_error' }, { status: 500 });
}
