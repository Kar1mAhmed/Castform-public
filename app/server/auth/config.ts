import type { NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { getEnv } from '@/server/env';
import { logger } from '@/server/logger';
import { credentialsSchema } from '@/server/validation/auth.schema';
import { provisionOAuthUser, verifyCredentials } from '@/server/services/auth.service';
import { getUserById } from '@/server/services/user.service';

/**
 * NextAuth configuration. Built per request because Cloudflare bindings and
 * secrets are only available inside a request context.
 */
export function buildAuthConfig(): NextAuthConfig {
  const env = getEnv();

  return {
    secret: env.AUTH_SECRET,
    basePath: '/api/auth',
    trustHost: true,
    session: { strategy: 'jwt' },
    providers: [
      Google({
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        authorization: {
          params: {
            prompt: 'consent',
            access_type: 'offline',
            response_type: 'code',
          },
        },
      }),
      Credentials({
        name: 'credentials',
        credentials: {
          username: { label: 'Username', type: 'text' },
          password: { label: 'Password', type: 'password' },
        },
        async authorize(credentials) {
          const parsed = credentialsSchema.safeParse(credentials);
          if (!parsed.success) return null;
          try {
            return await verifyCredentials(parsed.data.username, parsed.data.password);
          } catch (error) {
            logger.error('Credentials authentication failed', error);
            return null;
          }
        },
      }),
    ],
    callbacks: {
      async signIn({ account, profile }) {
        if (account?.provider !== 'google') return true;
        if (!profile?.sub || !profile.email) {
          logger.warn('Google sign-in rejected: incomplete profile');
          return false;
        }
        try {
          await provisionOAuthUser({
            id: profile.sub,
            name: profile.name ?? profile.email,
            email: profile.email,
            image: typeof profile.picture === 'string' ? profile.picture : undefined,
          });
          return true;
        } catch (error) {
          logger.error('Google sign-in failed', error);
          return false;
        }
      },

      async jwt({ token, user, account, profile }) {
        if (account?.provider === 'google' && profile) {
          token.id = profile.sub as string;
          token.email = profile.email;
          token.name = profile.name;
          token.picture = profile.picture;
          token.role = 'user';
        } else if (account?.provider === 'credentials' && user) {
          token.id = user.id as string;
          token.email = user.email;
          token.name = user.name;
          token.picture = user.image;
          token.role = 'user';
        }
        return token;
      },

      async session({ session, token }) {
        if (!token.id || !session.user) return session;

        session.user.id = token.id;
        const user = await getUserById(token.id);
        if (user) {
          session.user.subscription_status = user.subscription_status;
          session.user.can_make_calls = user.can_make_calls;
          session.user.email = user.email;
          session.user.name = user.name;
        } else {
          logger.warn('Session refers to a user that no longer exists', { userId: token.id });
        }
        return session;
      },
    },
    debug: env.NODE_ENV === 'development',
    pages: {
      signIn: '/auth/signin',
      error: '/auth/error',
    },
  };
}
