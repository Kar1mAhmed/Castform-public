import { z } from 'zod';

/** Form field the dashboard uploads the logo file in. */
export const LOGO_FORM_FIELD = 'logo';

export const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const;

export const MAX_LOGO_BYTES = 5 * 1024 * 1024;

export const logoKeyQuerySchema = z.object({
  key: z.string({ error: 'Missing key' }).min(1, 'Missing key'),
});
