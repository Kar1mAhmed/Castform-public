import { z } from 'zod';

/** Form field the dashboard uploads the logo file in. */
export const LOGO_FORM_FIELD = 'logo';

export const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const;

export const MAX_LOGO_BYTES = 5 * 1024 * 1024;

/** R2 keys of organization logos: `logo/<userId>.<ext>`. */
const LOGO_KEY_PATTERN = /^logo\/[A-Za-z0-9_-]+\.[A-Za-z0-9]{1,5}$/;

export const logoKeyQuerySchema = z.object({
  key: z
    .string({ error: 'Missing key' })
    .min(1, 'Missing key')
    .regex(LOGO_KEY_PATTERN, 'Invalid logo key'),
});
