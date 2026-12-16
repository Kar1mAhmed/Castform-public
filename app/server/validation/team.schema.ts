import { z } from 'zod';

export const inviteMemberSchema = z.object({
  email: z.email('Invalid email address'),
});

export const invitationIdSchema = z.object({
  invitationId: z.string().min(1, 'Invitation ID is required'),
});

export const removeMemberSchema = z.object({
  /** A member's user id, or the email of a pending invitation. */
  memberId: z.string().min(1, 'Member ID is required'),
});
