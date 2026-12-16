import { z } from 'zod';

export const summarizeWebsiteSchema = z.object({
  url: z
    .string({ error: 'URL is required' })
    .trim()
    .min(1, 'URL is required')
    .max(2048, 'URL is too long')
    .refine((value) => {
      try {
        const { protocol } = new URL(value);
        return protocol === 'http:' || protocol === 'https:';
      } catch {
        return false;
      }
    }, 'URL must be a valid http(s) address'),
});

export type SummarizeWebsiteInput = z.infer<typeof summarizeWebsiteSchema>;
