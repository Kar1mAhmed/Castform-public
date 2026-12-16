import 'server-only';
import type { NextRequest } from 'next/server';
import { getEnv } from '@/server/env';
import { handle, UnauthorizedError } from '@/server/http';

const ADMIN_REALM = 'Basic realm="Admin Panel"';

function readAdminCredentials(): { username: string; password: string } | null {
  const env = getEnv() as unknown as Record<string, string | undefined>;
  const username = env.ADMIN_USERNAME || process.env.ADMIN_USERNAME;
  const password = env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (!username || !password) return null;
  return { username, password };
}

/** Parses an `Authorization: Basic ...` header into username and password. */
function parseBasicAuth(header: string | null): { username: string; password: string } | null {
  if (!header?.startsWith('Basic ')) return null;
  let decoded: string;
  try {
    decoded = atob(header.slice(6).trim());
  } catch {
    return null;
  }
  const separator = decoded.indexOf(':');
  if (separator < 0) return null;
  return { username: decoded.slice(0, separator), password: decoded.slice(separator + 1) };
}

/**
 * Constant-time string comparison. Both values are hashed first so the
 * comparison neither short-circuits on the first differing byte nor leaks
 * the length of the expected value.
 */
async function timingSafeEqual(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

/**
 * Checks HTTP Basic credentials against ADMIN_USERNAME / ADMIN_PASSWORD.
 * Throws `UnauthorizedError` when they are missing or wrong.
 */
export async function requireAdmin(req: NextRequest): Promise<void> {
  const expected = readAdminCredentials();
  const given = parseBasicAuth(req.headers.get('authorization'));
  if (!expected || !given) throw new UnauthorizedError();
  // Compare both fields every time so timing does not reveal which one failed.
  const [userOk, passOk] = await Promise.all([
    timingSafeEqual(given.username, expected.username),
    timingSafeEqual(given.password, expected.password),
  ]);
  if (!userOk || !passOk) throw new UnauthorizedError();
}

/**
 * Like `handle()`, but requires admin Basic auth first and adds the
 * `WWW-Authenticate` challenge header to 401 responses.
 */
export function handleAdmin<P = Record<string, string>>(
  fn: (req: NextRequest, ctx: { params: Promise<P> }) => Promise<Response>,
) {
  const wrapped = handle<P>(async (req, ctx) => {
    await requireAdmin(req);
    return fn(req, ctx);
  });
  return async (req: NextRequest, ctx: { params: Promise<P> }) => {
    const res = await wrapped(req, ctx);
    if (res.status === 401) res.headers.set('WWW-Authenticate', ADMIN_REALM);
    return res;
  };
}
