import type { User } from '@/lib/types';
import { hashPassword } from '@/server/auth/password';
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
