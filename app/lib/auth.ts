import { getRequestContext } from '@cloudflare/next-on-pages';
import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { createUser, getUserById, getUserByEmail, getUserByUsername } from './user';
import { verifyPassword } from './password';



export const { handlers, auth, signIn, signOut } = NextAuth(req => {
    const { env } = getRequestContext();

    // Log auth configuration (excluding secrets)
    // console.log('🔐 Auth Configuration: ', {
    //     authUrl: env.AUTH_URL,
    //     nextAuthUrl: env.NEXTAUTH_URL,
    //     apiBaseUrl: env.API_BASE_URL,
    //     hasGoogleClientId: !!env.GOOGLE_CLIENT_ID,
    //     hasGoogleClientSecret: !!env.GOOGLE_CLIENT_SECRET,
    //     hasAuthSecret: !!env.AUTH_SECRET
    // });

    return {
        secret: env.AUTH_SECRET,
        basePath: '/api/auth',
        baseUrl: env.NEXTAUTH_URL,
        trustHost: true,
        session: { strategy: 'jwt' },
        providers: [
            Google({
                clientId: env.GOOGLE_CLIENT_ID,
                clientSecret: env.GOOGLE_CLIENT_SECRET,
                authorization: {
                    params: {
                        prompt: "consent",
                        access_type: "offline",
                        response_type: "code"
                    }
                }
            }),
            Credentials({
                name: "credentials",
                credentials: {
                    username: { label: "Username", type: "text" },
                    password: { label: "Password", type: "password" }
                },
                async authorize(credentials) {
                    if (!credentials?.username || !credentials?.password) {
                        return null;
                    }

                    try {
                        const user = await getUserByUsername(credentials.username as string);
                        
                        if (!user || user.auth_provider !== 'credentials' || !user.password_hash) {
                            return null;
                        }

                        const isValidPassword = await verifyPassword(
                            credentials.password as string, 
                            user.password_hash
                        );

                        if (!isValidPassword) {
                            return null;
                        }

                        return {
                            id: user.id,
                            email: user.email,
                            name: user.name,
                            image: user.image
                        };
                    } catch (error) {
                        console.error('❌ Credentials authentication error:', error);
                        return null;
                    }
                }
            }),
        ],
        callbacks: {
            async signIn({ user, account, profile }) {
                try {
                    if (account?.provider === 'google') {
                        if (!profile) {
                            console.error('❌ Sign in failed: No profile data received from Google');
                            return false;
                        }

                        console.log('👤 Attempting Google sign in for:', {
                            email: profile.email,
                            provider: account.provider,
                            profileReceived: !!profile
                        });

                        const existingUser = await getUserById(profile.sub as string);
                        if (!existingUser) {
                            console.log('📝 Creating new Google user:', profile.email);
                            const newUser = {
                                id: profile.sub as string,
                                name: profile.name as string,
                                email: profile.email as string,
                                image: profile.picture as string,
                                auth_provider: 'google' as const
                            };
                            await createUser(newUser);

                            console.log('✨ Creating default contact list for new user...');
                            const db = getRequestContext().env.CASTFORM_DB;
                            const now = new Date().toISOString();
                            const defaultListName = 'My Contact List';
                            const defaultListDesc = 'A default list for your contacts.';

                            await db.prepare(
                                'INSERT INTO ContactLists (name, description, user_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
                            ).bind(defaultListName, defaultListDesc, newUser.id, now, now).run();
                            console.log('✅ Default contact list created successfully.');
                        }
                    } else if (account?.provider === 'credentials') {
                        // For credentials, the user is already validated in the authorize function
                        console.log('👤 Credentials sign in successful for:', user?.email);
                    }
                    return true;
                } catch (error) {
                    console.error('❌ Sign in error:', error instanceof Error ? error.message : 'Unknown error');
                    return false;
                }
            },
            async jwt({ token, user, account, profile }) {
                if (account?.provider === 'google' && profile) {
                    token.id = profile.sub; // Store Google ID in token
                    token.email = profile.email;
                    token.name = profile.name;
                    token.picture = profile.picture;
                    token.role = (user as any)?.role ?? 'user';
                } else if (account?.provider === 'credentials' && user) {
                    token.id = user.id; // Store user ID for credentials
                    token.email = user.email;
                    token.name = user.name;
                    token.picture = user.image;
                    token.role = 'user';
                }
                return token;
            },

            async session({ session, token }) {
                if (token.id && session.user) {
                    session.user.id = token.id as string;
                    console.log('🔍 Session callback - loading user data for ID:', token.id);
                    const user = await getUserById(token.id as string);
                    if (user) {
                        console.log('✅ User data loaded:', { id: user.id, name: user.name, email: user.email, auth_provider: user.auth_provider });
                        (session.user as any).subscription_status = user.subscription_status;
                        (session.user as any).can_make_calls = user.can_make_calls;
                        // Ensure email and name are properly set for username auth
                        session.user.email = user.email;
                        session.user.name = user.name;
                    } else {
                        console.error('❌ No user found for ID:', token.id);
                    }
                }
                return session;
            }
        },
        debug: env.NODE_ENV === 'development',
        pages: {
            signIn: '/auth/signin',
            error: '/auth/error',
        }
    }
}); 