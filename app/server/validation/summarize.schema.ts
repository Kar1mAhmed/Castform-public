import { z } from 'zod';

export const summarizeWebsiteSchema = z.object({
  url: z.string({ error: 'URL is required' }).min(1, 'URL is required'),
});

export type SummarizeWebsiteInput = z.infer<typeof summarizeWebsiteSchema>;
