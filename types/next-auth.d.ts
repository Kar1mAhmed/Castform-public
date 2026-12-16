import 'next-auth';
import '@auth/core/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
      /** Loaded from the Users row on every session read. */
      subscription_status?: string | null;
      can_make_calls?: boolean | null;
    };
  }
}

// next-auth v5 re-exports its JWT type from @auth/core, so augment it there.
declare module '@auth/core/jwt' {
  interface JWT {
    id?: string;
    role?: string;
  }
}
