import { handle, ok, requireSession } from '@/server/http';
import { LOGO_FORM_FIELD } from '@/server/validation/organization.schema';
import * as organizationService from '@/server/services/organization.service';

export const runtime = 'edge';

/** Upload the organization logo (multipart form, field `logo`). */
export const POST = handle(async (req) => {
  const session = await requireSession();
  const formData = await req.formData();
  return ok(await organizationService.uploadLogo(session.user, formData.get(LOGO_FORM_FIELD)));
});

/** The organization's logo key and name. */
export const GET = handle(async () => {
  const session = await requireSession();
  return ok(await organizationService.getLogo(session.user.id));
});

export const DELETE = handle(async () => {
  const session = await requireSession();
  await organizationService.deleteLogo(session.user.id);
  return ok({ success: true, message: 'Logo deleted successfully' });
});
