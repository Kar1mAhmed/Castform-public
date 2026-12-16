import { z } from 'zod';

/** Body sent by the voice agent's `bookMeeting` tool. */
export const bookMeetingSchema = z.object({
  dateTime: z.iso.datetime(),
  attendeeEmail: z.email('Invalid email format'),
  description: z.string().min(1, 'Description cannot be empty.'),
});

export const bookMeetingQuerySchema = z.object({
  userId: z.string({ error: 'Missing userId in query parameters' }).min(1, 'Missing userId in query parameters'),
});
