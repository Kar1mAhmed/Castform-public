import type { User } from '@/lib/types';
import { hashPassword } from '@/server/auth/password';
import * as userRepo from '@/server/db/repositories/user.repository';
import { ConflictError } from '@/server/http/errors';
import { logger } from '@/server/logger';

export interface CredentialsSignupInput {
  name: string;
  username: string;
  password: string;
}

/**
 * Registers a username/password account together with its default
 * contact list. Throws `ConflictError` when the username is taken.
 */
export async function signupWithCredentials({ name, username, password }: CredentialsSignupInput): Promise<User> {
  if (await userRepo.findUserByUsername(username)) {
    throw new ConflictError('An account with this username already exists');
  }

  const id = crypto.randomUUID();
  await userRepo.insertCredentialsUserWithDefaults({
    id,
    name,
    username,
    // Credentials users have no email; keep a unique placeholder in the NOT NULL column.
    email: `@${username}`,
    passwordHash: await hashPassword(password),
  });
  logger.info('Credentials user created', { userId: id });

  const created = await userRepo.findUserById(id);
  if (!created) throw new Error('User created but could not be retrieved');
  return created;
}
