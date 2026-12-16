import { handle, parseQuery } from '@/server/http';
import { logoKeyQuerySchema } from '@/server/validation/organization.schema';
import * as organizationService from '@/server/services/organization.service';

export const runtime = 'edge';

/** Streams a stored logo image from R2. */
export const GET = handle(async (req) => {
  const { key } = parseQuery(req, logoKeyQuerySchema);
  const object = await organizationService.getLogoObject(key);

  const headers = new Headers();
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Content-Length', object.size.toString());
  headers.set('ETag', object.httpEtag);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  return new Response(object.body, { headers });
});
