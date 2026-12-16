import type { User } from '@/lib/types';
import { hashPassword, verifyAgainstDummyHash, verifyPassword } from '@/server/auth/password';
import { createUser } from './user.service';
import * as userRepo from '@/server/db/repositories/user.repository';
import { ConflictError } from '@/server/http/errors';
import { logger } from '@/server/logger';

const USERNAME_TAKEN = 'An account with this username already exists';

export interface CredentialsSignupInput {
  name: string;
  username: string;
  password: string;
}

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && error.message.includes('UNIQUE constraint failed');
}

/**
 * Registers a username/password account together with its default
 * contact list. Throws `ConflictError` when the username is taken.
 */
export async function signupWithCredentials({ name, username, password }: CredentialsSignupInput): Promise<User> {
  if (await userRepo.findUserByUsername(username)) {
    throw new ConflictError(USERNAME_TAKEN);
  }

  const id = crypto.randomUUID();
  try {
    await userRepo.insertCredentialsUserWithDefaults({
      id,
      name,
      username,
      // Credentials users have no email; keep a unique placeholder in the NOT NULL column.
      email: `@${username}`,
      passwordHash: await hashPassword(password),
    });
  } catch (error) {
    // A concurrent signup took the username between the check and the insert.
    if (isUniqueConstraintError(error)) throw new ConflictError(USERNAME_TAKEN);
    throw error;
  }
  logger.info('Credentials user created', { userId: id });

  const created = await userRepo.findUserById(id);
  if (!created) throw new Error('User created but could not be retrieved');
  return created;
}

/** The public profile NextAuth gets for a signed-in user. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  image?: string;
}

/**
 * Checks a username/password pair. Returns the user on success and null on
 * any failure, without saying which part was wrong.
 */
export async function verifyCredentials(username: string, password: string): Promise<AuthUser | null> {
  const user = await userRepo.findUserByUsername(username);
  if (!user || user.auth_provider !== 'credentials' || !user.password_hash) {
    await verifyAgainstDummyHash(password);
    return null;
  }
  if (!(await verifyPassword(password, user.password_hash))) return null;
  return { id: user.id, email: user.email, name: user.name, image: user.image };
}

export interface OAuthProfile {
  id: string;
  name: string;
  email: string;
  image?: string;
}

/**
 * Makes sure a user signing in with Google has an account: on first sign-in
 * creates the user (activating pending team invitations) and their default
 * contact list.
 */
export async function provisionOAuthUser(profile: OAuthProfile): Promise<void> {
  if (await userRepo.findUserById(profile.id)) return;

  await createUser({ ...profile, auth_provider: 'google' });
  await userRepo.insertDefaultContactList(profile.id);
  logger.info('Google user created', { userId: profile.id });
}
