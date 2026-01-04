import { NextRequest, NextResponse } from 'next/server';
import { createUserWithCredentials } from '@/lib/user';
import { z } from 'zod';

export const runtime = 'edge';

const signupSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  username: z.string().min(3, 'Username must be at least 3 characters').max(50, 'Username too long')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number')
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, username, password } = signupSchema.parse(body);

    // Create user with credentials
    const user = await createUserWithCredentials(name, username, password);

    return NextResponse.json({
      success: true,
      message: 'Account created successfully. You can now sign in.',
      userId: user.id
    }, { status: 201 });

  } catch (error) {
    console.error('Signup error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Validation failed',
        details: error.issues
      }, { status: 400 });
    }

    if (error instanceof Error) {
      if (error.message.includes('already exists')) {
        return NextResponse.json({
          error: 'An account with this username already exists'
        }, { status: 409 });
      }
    }

    return NextResponse.json({
      error: 'Failed to create account'
    }, { status: 500 });
  }
}
