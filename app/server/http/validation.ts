import type { NextRequest } from 'next/server';
import type { z } from 'zod';
import { BadRequestError, ValidationError } from './errors';

/** Reads the JSON body and validates it against a zod schema. */
export async function parseJson<S extends z.ZodType>(req: NextRequest, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new BadRequestError('Request body must be valid JSON');
  }
  return parseWith(schema, body);
}

/** Validates query-string parameters against a zod schema. */
export function parseQuery<S extends z.ZodType>(req: NextRequest, schema: S): z.infer<S> {
  return parseWith(schema, Object.fromEntries(req.nextUrl.searchParams));
}

export function parseWith<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ValidationError(result.error.flatten());
  }
  return result.data;
}
