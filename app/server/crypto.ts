import { getEnv } from './env';

/**
 * AES-256-GCM encryption for secrets stored in D1 (e.g. OAuth tokens).
 *
 * Stored format: `<base64 iv>:<base64 ciphertext+tag>`. Every call uses a
 * fresh random 96-bit IV. The key is the hex-encoded `ENCRYPTION_KEY` secret.
 */

const ALGORITHM = 'AES-GCM';
const IV_BYTES = 12;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  const secret = getEnv().ENCRYPTION_KEY;
  if (!secret) throw new Error('ENCRYPTION_KEY is not set in the environment variables.');
  return crypto.subtle.importKey('raw', hexToBytes(secret), { name: ALGORITHM, length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptSecret(plaintext: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = await crypto.subtle.encrypt({ name: ALGORITHM, iv }, await getKey(), new TextEncoder().encode(plaintext));
  return `${bytesToBase64(iv)}:${bytesToBase64(new Uint8Array(ciphertext))}`;
}

export async function decryptSecret(stored: string): Promise<string> {
  const [ivBase64, ciphertextBase64] = stored.split(':');
  if (!ivBase64 || !ciphertextBase64) throw new Error('Malformed encrypted value');
  const plaintext = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv: base64ToBytes(ivBase64) },
    await getKey(),
    base64ToBytes(ciphertextBase64),
  );
  return new TextDecoder().decode(plaintext);
}
