# Server layer

All server-side code lives here, split into layers that only depend
downward:

```
app/api/**/route.ts      HTTP: auth, parse input, call a service, return JSON
        │
app/server/services/     Business rules. No Request/Response, no SQL.
        │
app/server/db/repositories/   SQL against D1. No business rules.
app/server/integrations/      Clients for Vapi, Stripe, Google, Gemini, Resend.
```

Shared pieces:

| Path | Purpose |
| --- | --- |
| `env.ts` | `getEnv()`, `getDb()`, `getKv()`, `getBucket()` — the only place that calls `getRequestContext()` |
| `http/` | `handle()` wrapper, typed errors (`NotFoundError`, ...), `parseJson()` with zod, `requireSession()` / `requireContext()` |
| `db/query.ts` | `queryAll`, `queryFirst`, `execute`, `batch` helpers over D1 |
| `validation/` | zod schemas for request bodies, one file per domain |
| `logger.ts` | `logger.debug/info/warn/error`; debug is silent in production |

## Conventions

- File names: `<domain>.repository.ts`, `<domain>.service.ts`, `<domain>.schema.ts`.
- Services export plain functions (or a `const xService = { ... }` object)
  and throw errors from `http/errors.ts`; route handlers never contain
  business logic or SQL.
- Resource queries are scoped by `accountId` from `requireContext(req)`,
  which already resolves personal vs. team context.
- Error responses keep the `{ error: string }` shape the UI reads, plus a
  machine-readable `code`.

## A typical route

```ts
import { handle, ok, parseJson, requireContext } from '@/server/http';
import { createAgentSchema } from '@/server/validation/agent.schema';
import * as agentService from '@/server/services/agent.service';

export const runtime = 'edge';

export const POST = handle(async (req) => {
  const { accountId } = await requireContext(req);
  const input = await parseJson(req, createAgentSchema);
  return ok(await agentService.createAgent(accountId, input), { status: 201 });
});
```
