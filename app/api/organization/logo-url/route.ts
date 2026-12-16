import { handle, parseQuery, requireSession } from '@/server/http';
import { logoKeyQuerySchema } from '@/server/validation/organization.schema';
import * as organizationService from '@/server/services/organization.service';

export const runtime = 'edge';

/** Streams a stored organization logo from R2. */
export const GET = handle(async (req) => {
  await requireSession();
  const { key } = parseQuery(req, logoKeyQuerySchema);
  const object = await organizationService.getLogoObject(key);

  const headers = new Headers();
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Content-Length', object.size.toString());
  headers.set('ETag', object.httpEtag);
  headers.set('X-Content-Type-Options', 'nosniff');
  // Same key is reused when a logo is replaced, so it must not be cached as immutable.
  headers.set('Cache-Control', 'private, no-cache');
  return new Response(object.body, { headers });
});
