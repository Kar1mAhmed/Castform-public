import type { User } from '@/lib/types';
import { convertPendingInvitationsToTeamMembership } from '@/server/services/team.service';
import * as userRepo from '@/server/db/repositories/user.repository';
import type { UserProfileUpdate } from '@/server/db/repositories/user.repository';
import { NotFoundError } from '@/server/http/errors';
import { logger } from '@/server/logger';

export type NewUser = Omit<User, 'created_at' | 'updated_at'>;

export function getUserById(id: string): Promise<User | null> {
  return userRepo.findUserById(id);
}

export function getUserByEmail(email: string): Promise<User | null> {
  return userRepo.findUserByEmail(email);
}

export function getUserByUsername(username: string): Promise<User | null> {
  return userRepo.findUserByUsername(username);
}

/** Like `getUserById`, but throws `NotFoundError` when the user does not exist. */
export async function requireUserById(id: string): Promise<User> {
  const user = await userRepo.findUserById(id);
  if (!user) throw new NotFoundError('User not found');
  return user;
}

/**
 * Creates a user row and activates any team invitations that were sent to
 * their email before they signed up.
 */
export async function createUser(userData: NewUser): Promise<User> {
  await userRepo.insertUser({
    id: userData.id,
    name: userData.name,
    email: userData.email,
    image: userData.image,
  });

  await activatePendingInvitations(userData.email, userData.id);

  const created = await userRepo.findUserById(userData.id);
  if (!created) throw new Error('User created but could not be retrieved');
  return created;
}

/** Converts pending team invitations for `email`; never fails the caller. */
async function activatePendingInvitations(email: string, userId: string): Promise<void> {
  try {
    const activated = await convertPendingInvitationsToTeamMembership(email, userId);
    if (activated) logger.info('Activated pending team invitations for new user', { userId });
  } catch (error) {
    logger.error('Failed to convert pending invitations for new user', error);
  }
}

/** Updates name / email / image. Returns the updated user, or null if they do not exist. */
export async function updateUser(userId: string, updates: UserProfileUpdate): Promise<User | null> {
  const existing = await userRepo.findUserById(userId);
  if (!existing) return null;

  const changed = await userRepo.updateUserProfile(userId, updates);
  return changed ? userRepo.findUserById(userId) : existing;
}

export function deleteUser(userId: string): Promise<boolean> {
  return userRepo.deleteUserById(userId);
}

/** Fresh billing flags for the signed-in user (used to refresh the session). */
export async function getSubscriptionState(userId: string) {
  const user = await requireUserById(userId);
  return {
    subscription_status: user.subscription_status,
    can_make_calls: user.can_make_calls,
  };
}
