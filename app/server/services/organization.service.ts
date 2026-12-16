import { nanoid } from 'nanoid';
import { getBucket } from '../env';
import * as organizationRepo from '../db/repositories/organization.repository';
import { BadRequestError, NotFoundError } from '../http/errors';
import { logger } from '../logger';
import { ALLOWED_LOGO_TYPES, MAX_LOGO_BYTES } from '../validation/organization.schema';

const DEFAULT_ORGANIZATION_NAME = 'My Organization';

type LogoFormat = { contentType: 'image/jpeg' | 'image/png' | 'image/webp'; extension: 'jpg' | 'png' | 'webp' };

export interface OrganizationLogo {
  logoUrl: string | null;
  organizationName: string | null;
}

/** Detects JPEG, PNG or WebP from the file's leading bytes; the client-declared type is not trusted. */
function detectLogoFormat(bytes: Uint8Array): LogoFormat | null {
  const startsWith = (signature: number[], offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);
  if (startsWith([0xff, 0xd8, 0xff])) return { contentType: 'image/jpeg', extension: 'jpg' };
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { contentType: 'image/png', extension: 'png' };
  // "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return { contentType: 'image/webp', extension: 'webp' };
  }
  return null;
}

export async function getLogo(userId: string): Promise<OrganizationLogo> {
  const org = await organizationRepo.findByUserId(userId);
  return { logoUrl: org?.logo_url || null, organizationName: org?.name || null };
}

/**
 * Stores the user's organization logo in R2 under `logo/<userId>.<ext>` and
 * records the key on the organization (creating it if needed).
 */
export async function uploadLogo(
  user: { id: string; name?: string | null },
  file: FormDataEntryValue | null,
): Promise<{ logoUrl: string; organizationName: string }> {
  if (!file || typeof file === 'string') throw new BadRequestError('No file provided');

  if (!(ALLOWED_LOGO_TYPES as readonly string[]).includes(file.type)) {
    throw new BadRequestError('Invalid file type. Only JPEG, PNG, and WebP are allowed.');
  }
  if (file.size === 0) throw new BadRequestError('No file provided');
  if (file.size > MAX_LOGO_BYTES) throw new BadRequestError('File too large. Maximum size is 5MB.');

  const data = await file.arrayBuffer();
  if (data.byteLength > MAX_LOGO_BYTES) throw new BadRequestError('File too large. Maximum size is 5MB.');

  const format = detectLogoFormat(new Uint8Array(data, 0, Math.min(16, data.byteLength)));
  if (!format) throw new BadRequestError('Invalid file type. Only JPEG, PNG, and WebP are allowed.');

  // The extension comes from the detected format, never from the client's file name.
  const key = `logo/${user.id}.${format.extension}`;
  const stored = await getBucket().put(key, data, { httpMetadata: { contentType: format.contentType } });
  if (!stored) throw new Error('Failed to upload file');

  const organizationName = user.name || DEFAULT_ORGANIZATION_NAME;
  const now = new Date().toISOString();
  const existing = await organizationRepo.findByUserId(user.id);
  if (existing) {
    await organizationRepo.updateLogo(user.id, key, now);
    if (existing.logo_url && existing.logo_url !== key) await deleteObjectQuietly(existing.logo_url);
  } else {
    await organizationRepo.insert({ id: nanoid(), userId: user.id, name: organizationName, logoUrl: key, now });
  }

  return { logoUrl: key, organizationName };
}

async function deleteObjectQuietly(key: string) {
  try {
    await getBucket().delete(key);
  } catch (error) {
    logger.warn('Failed to delete previous organization logo', error);
  }
}

export async function deleteLogo(userId: string): Promise<void> {
  const org = await organizationRepo.findByUserId(userId);
  if (org?.logo_url) await getBucket().delete(org.logo_url);
  await organizationRepo.updateLogo(userId, null, new Date().toISOString());
}

/** Reads a stored logo object from R2. */
export async function getLogoObject(key: string): Promise<R2ObjectBody> {
  const object = await getBucket().get(key);
  if (!object) throw new NotFoundError('Object not found');
  return object;
}
