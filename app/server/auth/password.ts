/**
 * Password hashing with PBKDF2-SHA256 via the Web Crypto API (works on the
 * Cloudflare edge runtime).
 *
 * Stored format: base64(salt[16] || derivedKey[32]).
 */
const SALT_BYTES = 16;
const ITERATIONS = 100_000;
const KEY_BITS = 256;

async function deriveKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), { name: 'PBKDF2' }, false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

/** Hashes a password with a fresh random salt. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await deriveKey(password, salt);

  const combined = new Uint8Array(salt.length + derived.length);
  combined.set(salt);
  combined.set(derived, salt.length);
  return btoa(String.fromCharCode(...combined));
}

/** Verifies a password against a hash produced by `hashPassword`. */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    const combined = Uint8Array.from(atob(hash), (char) => char.charCodeAt(0));
    const salt = combined.slice(0, SALT_BYTES);
    const storedHash = combined.slice(SALT_BYTES);
    const derivedHash = await deriveKey(password, salt);

    return timingSafeEqual(derivedHash, storedHash);
  } catch {
    // Malformed stored hash.
    return false;
  }
}

/**
 * Constant-time byte comparison: always walks the whole input so the time
 * taken does not reveal how many leading bytes matched.
 */
export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

/** Generates a random 256-bit token, hex encoded (for verification / reset links). */
export function generateSecureToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** True when the ISO timestamp is in the past. */
export function isTokenExpired(expiresAt: string): boolean {
  return new Date() > new Date(expiresAt);
}

/** ISO timestamp `hoursFromNow` hours in the future (default 1 hour). */
export function generateTokenExpiry(hoursFromNow: number = 1): string {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + hoursFromNow);
  return expiry.toISOString();
}

// Cache the resolved string, not a promise: Workers must not share pending promises across requests.
let dummyHash: string | undefined;

/**
 * Runs a full password verification against a throwaway hash. Call it when
 * the account does not exist so that "unknown user" takes as long as
 * "wrong password" and response timing does not reveal valid usernames.
 */
export async function verifyAgainstDummyHash(password: string): Promise<void> {
  dummyHash ??= await hashPassword(generateSecureToken());
  await verifyPassword(password, dummyHash);
}
