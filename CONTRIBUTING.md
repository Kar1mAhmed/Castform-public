# Contributing to Castform

Thanks for helping out. This page covers the workflow and the rules for where
code goes. For local setup see [docs/getting-started.md](docs/getting-started.md).

## Workflow

1. Branch from `main` (or from the integration branch you were asked to
   target).
2. Make small, focused commits.
3. Run `npm run check` (typecheck + lint) and, for anything that touches the
   build, `npx next build`.
4. Open a pull request using the template. CI must pass before merging.

### Branch names

`<type>/<short-description>` in kebab-case, using the same types as commits:

```
feat/campaign-scheduling
fix/vapi-webhook-404
refactor/agents-service
docs/deployment-guide
chore/upgrade-wrangler
```

### Commit messages

[Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <imperative summary, lower case, no period>

<optional body: what and why>
```

| Type           | For                                  |
| -------------- | ------------------------------------ |
| `feat`         | A user-visible feature               |
| `fix`          | A bug fix                            |
| `refactor`     | Code change with no behaviour change |
| `perf`         | Performance improvement              |
| `docs`         | Documentation only                   |
| `test`         | Tests only                           |
| `build` / `ci` | Build system, dependencies, CI       |
| `chore`        | Anything else (tooling, cleanup)     |

Scopes are optional and usually a domain or layer: `feat(calls): ...`,
`fix(billing): ...`, `refactor(server): ...`. Mark breaking changes with `!`
(`feat(api)!: ...`) and explain them in the body.

### Before opening a PR

- `npm run check` passes with no errors.
- New environment variables are in `.dev.vars.example` and
  [docs/configuration.md](docs/configuration.md).
- Schema changes are a **new** migration file (see
  [docs/database.md](docs/database.md)); existing migrations are never edited
  or renamed.
- No secrets, real customer data, personal emails or phone numbers in code,
  fixtures or docs.
- Docs are updated when behaviour, setup or configuration changes.

## Where code goes

The backend is layered; dependencies only point downward. Details in
[docs/architecture.md](docs/architecture.md#backend-layers).

| You are writing...                               | Put it in                                           | Rules                                                                                                                                                                                          |
| ------------------------------------------------ | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An HTTP endpoint                                 | `app/api/<domain>/.../route.ts`                     | `export const runtime = 'edge'`. Wrap handlers in `handle()`, get the account with `requireContext(req)`, validate with `parseJson(req, schema)`, call one service. No SQL, no business logic. |
| Business logic                                   | `app/server/services/<domain>.service.ts`           | Plain functions. Take the `accountId` as an argument. Throw errors from `app/server/http/errors.ts`. No `Request`/`Response`, no SQL.                                                          |
| SQL                                              | `app/server/db/repositories/<domain>.repository.ts` | Parameterised queries via `app/server/db/query.ts`. Every resource query is scoped by account ID. No business rules.                                                                           |
| A call to Vapi, Stripe, Google, Gemini or Resend | `app/server/integrations/`                          | Thin typed clients. No database access.                                                                                                                                                        |
| Request body schemas                             | `app/server/validation/<domain>.schema.ts`          | zod.                                                                                                                                                                                           |
| Env vars and bindings                            | `app/server/env.ts`                                 | The only place that calls `getRequestContext()`.                                                                                                                                               |
| A reusable UI primitive                          | `app/components/ui/`                                | Radix + Tailwind + `cva`; no data fetching.                                                                                                                                                    |
| A feature component                              | `app/components/<feature>/`                         | Uses `ui/` primitives and the feature's hooks.                                                                                                                                                 |
| Client data fetching                             | the feature's typed API module and hooks            | Go through `apiClient()` so the `x-active-context` header is sent.                                                                                                                             |
| A page                                           | `app/(dashboard)/<page>/page.tsx`                   | Compose feature components; keep logic in hooks.                                                                                                                                               |
| A schema change                                  | `migrations/NNN_description.sql`                    | Created with `npx wrangler d1 migrations create castform-voice <name>`.                                                                                                                        |

Legacy code in `app/lib/` and fat route handlers is being migrated to this
structure. When you touch it, move it toward the layout above rather than
adding to it.

### Other conventions

- TypeScript everywhere; avoid `any` in new code (lint warns).
- Log through `app/server/logger.ts`, not `console.log`, in server code.
- API errors use the `{ error: string, code?: string }` shape the UI reads.
- Format with Prettier (the repo's config) and keep ESLint at zero errors.

## License

This repository has no open-source license; all rights are reserved by the
owner. Contributions are by invitation. Ask the repository owner before
reusing the code elsewhere.
