import { ok } from '@/server/http';
import { handleAdmin } from '@/server/guards/admin';
import * as adminService from '@/server/services/admin.service';

export const runtime = 'edge';

export const GET = handleAdmin(async () => ok(await adminService.getUsersOverview()));
