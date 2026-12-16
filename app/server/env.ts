import 'server-only';
import { getRequestContext } from '@cloudflare/next-on-pages';

/**
 * Access to Cloudflare bindings and secrets for the current request.
 *
 * Everything that reads `env` should go through these helpers so that the
 * rest of the server code never touches `getRequestContext()` directly.
 */
export function getEnv(): CloudflareEnv {
  try {
    return getRequestContext().env;
  } catch (error) {
    if (error instanceof Error && error.message.includes('Could not find Cloudflare environment')) {
      throw new Error(
        'Cloudflare environment is not available. This is expected at build time; at runtime make sure the app runs through next-on-pages or `next dev` with setupDevPlatform().',
      );
    }
    throw error;
  }
}

/** The D1 database binding. */
export function getDb(): D1Database {
  return getEnv().CASTFORM_DB;
}

/** The KV namespace binding. */
export function getKv(): KVNamespace {
  return getEnv().CASTFORM_KV;
}

/** The R2 bucket binding used for uploaded assets (e.g. organization logos). */
export function getBucket(): R2Bucket {
  return getEnv().CASTFORM_R2;
}
