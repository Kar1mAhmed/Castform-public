# Database

Castform stores relational data in **Cloudflare D1** (SQLite), bound as
`CASTFORM_DB` to the database `castform-voice`. The schema is defined only by
the SQL files in [`migrations/`](../migrations); there is no ORM.

For a summary of the tables and how they relate, see
[architecture.md → Data model](architecture.md#data-model).

## How migrations work

Wrangler applies every `.sql` file in `migrations/` (the `migrations_dir` in
[`wrangler.jsonc`](../wrangler.jsonc)) in filename order and records each
applied file name in a `d1_migrations` table inside the database. Files that
are already recorded are skipped, so applying is idempotent.

```bash
npm run db:migrate:local    # local database in .wrangler/state (used by npm run dev)
npm run db:migrate:remote   # the real D1 database in your Cloudflare account
```

Both are wrappers for `wrangler d1 migrations apply castform-voice --local` /
`--remote`. Wrangler asks for confirmation before applying; set `CI=1` to skip
the prompt in scripts.

List what is pending without applying anything:

```bash
npx wrangler d1 migrations list castform-voice --local
```

## Creating a migration

```bash
npx wrangler d1 migrations create castform-voice add_call_tags
# -> migrations/017_add_call_tags.sql
```

Then write the SQL in the new file and apply it locally with
`npm run db:migrate:local`.

Rules:

- **Never edit or rename a migration that has been merged.** Databases that
  already applied it will not re-run it, so the change silently never reaches
  them. Write a new migration instead.
- Keep each migration small and focused on one change.
- SQLite has limited `ALTER TABLE`: adding a column is fine; changing or
  dropping a column means creating a new table, copying the data, dropping
  the old table and renaming (see `008_remove_contact_fields.sql`).
- Add an index for every column you filter or join on (`user_id`, foreign
  keys, status fields).
- Commit the migration together with the repository and service code that
  depends on it.

## The two `015` migrations

There are two migrations numbered 015:

```
015_create_organizations_table.sql
015_create_pending_invitations_table.sql
```

This is a historical accident and is **intentional to keep**. Wrangler tracks
migrations by full file name, not by number, so both are applied (in
alphabetical order) and nothing breaks. Renaming either file would make
Wrangler treat it as a new migration on every database that already applied
it, and re-running a `CREATE TABLE` fails. New migrations continue from the
highest number (`017` and up).

## Inspecting data

```bash
# local
npx wrangler d1 execute castform-voice --local --command "SELECT id, username, subscription_status FROM Users"

# production (read carefully before running anything that writes)
npx wrangler d1 execute castform-voice --remote --command "SELECT COUNT(*) FROM Calls"
```

To start over locally, delete `.wrangler/state` and run
`npm run db:migrate:local` again.

## Notes on the existing schema

- SQLite table names are case-insensitive, so `Users` and `users` (used in
  migration 010) refer to the same table.
- `Teams` and `Billing` in `001_init.sql` are empty stubs; team membership
  lives in `Team` (013) and `PendingInvitations` (015), billing state in
  `Users`, `subscriptions` and `invoices` (010).
- `Calls`, `Agents` and `phone_numbers` were recreated by later migrations
  (`003`, `004`, `006`); the final shape is the sum of all migrations, not
  `001_init.sql` alone.
