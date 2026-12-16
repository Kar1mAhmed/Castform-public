/* eslint-disable no-console */
const isDev = process.env.NODE_ENV !== 'production';

/**
 * Minimal structured logger. `debug` output is dropped in production so
 * request-level tracing does not leak into Cloudflare logs.
 */
export const logger = {
  debug: (message: string, meta?: unknown) => {
    if (isDev) console.debug(`[debug] ${message}`, meta ?? '');
  },
  info: (message: string, meta?: unknown) => console.info(`[info] ${message}`, meta ?? ''),
  warn: (message: string, meta?: unknown) => console.warn(`[warn] ${message}`, meta ?? ''),
  error: (message: string, error?: unknown) => console.error(`[error] ${message}`, error ?? ''),
};
