import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(50, 'Username too long')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    // Bound the PBKDF2 input so huge passwords cannot be used to burn CPU.
    .max(128, 'Password must be at most 128 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one lowercase letter, one uppercase letter, and one number',
    ),
});

export type SignupInput = z.infer<typeof signupSchema>;

/** Shape of the username/password pair NextAuth passes to `authorize`. */
export const credentialsSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1).max(128),
});
