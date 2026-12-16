import { handle, ok, parseJson, requireSession } from '@/server/http';
import { summarizeWebsiteSchema } from '@/server/validation/summarize.schema';
import { summarizeWebsite } from '@/server/services/website-summary.service';

export const runtime = 'edge';

export const POST = handle(async (req) => {
  await requireSession();
  const { url } = await parseJson(req, summarizeWebsiteSchema);
  return ok({ summary: await summarizeWebsite(url) });
});
