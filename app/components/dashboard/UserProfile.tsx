import type { User } from 'next-auth';

import UserDropdown from './UserDropdown';

/** Sidebar footer showing the signed-in user; renders nothing when signed out. */
export default function UserProfile({ user, isCollapsed }: { user: User | null; isCollapsed: boolean }) {
  if (!user) return null;
  return <UserDropdown user={user} isCollapsed={isCollapsed} />;
}
