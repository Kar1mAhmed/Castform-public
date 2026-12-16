/** @deprecated use '@/server/services/user.service' */
export {
  createUser,
  getUserById,
  getUserByEmail,
  getUserByUsername,
  updateUser,
  deleteUser,
} from '@/server/services/user.service';

import type { User } from './types';
import { signupWithCredentials } from '@/server/services/auth.service';

/** @deprecated use `signupWithCredentials` from '@/server/services/auth.service' */
export function createUserWithCredentials(name: string, username: string, password: string): Promise<User> {
  return signupWithCredentials({ name, username, password });
}
