import { BadRequestError, created, handle, ValidationError } from '@/server/http';
import { signupSchema } from '@/server/validation/auth.schema';
import { signupWithCredentials } from '@/server/services/auth.service';

export const runtime = 'edge';

export const POST = handle(async (req) => {
  const body = await req.json().catch(() => {
    throw new BadRequestError('Request body must be valid JSON');
  });

  // The signup form shows `details[0].message`, so keep zod's issue list as details.
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) throw new ValidationError(parsed.error.issues, 'Validation failed');

  const user = await signupWithCredentials(parsed.data);
  return created({
    success: true,
    message: 'Account created successfully. You can now sign in.',
    userId: user.id,
  });
});
