import { nanoid } from 'nanoid';
import { getBucket } from '../env';
import * as organizationRepo from '../db/repositories/organization.repository';
import { BadRequestError, NotFoundError } from '../http/errors';
import { ALLOWED_LOGO_TYPES, MAX_LOGO_BYTES } from '../validation/organization.schema';

const DEFAULT_ORGANIZATION_NAME = 'My Organization';

export interface OrganizationLogo {
  logoUrl: string | null;
  organizationName: string | null;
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
  if (file.size > MAX_LOGO_BYTES) throw new BadRequestError('File too large. Maximum size is 5MB.');

  const extension = file.name.split('.').pop();
  const key = `logo/${user.id}.${extension}`;

  const stored = await getBucket().put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });
  if (!stored) throw new Error('Failed to upload file');

  const organizationName = user.name || DEFAULT_ORGANIZATION_NAME;
  const now = new Date().toISOString();
  const existing = await organizationRepo.findByUserId(user.id);
  if (existing) {
    await organizationRepo.updateLogo(user.id, key, now);
  } else {
    await organizationRepo.insert({ id: nanoid(), userId: user.id, name: organizationName, logoUrl: key, now });
  }

  return { logoUrl: key, organizationName };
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
