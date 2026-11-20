# Moving the Growly database to Supabase (or Neon)

The database is standard Postgres + Prisma. Moving hosts is an **env-only**
change — no code edits. Create the account/project under the **owner's own**
email/GitHub so they keep full control; never share a throwaway account.

## Steps

1. Create a project at supabase.com (or neon.tech) under the owner's account.
2. From the project's connection settings, copy two URLs:
   - **Pooled** URL (Supabase: the PgBouncer/transaction-pooler URL, port 6543)
   - **Direct** URL (Supabase: direct connection, port 5432)
3. Set env for `apps/admin` (`.env` locally, or your host's env settings):
   ```
   DATABASE_URL="<pooled url>"
   DIRECT_URL="<direct url>"
   ```
   The running app uses `DATABASE_URL`; Prisma migrations automatically
   prefer `DIRECT_URL` (see `apps/admin/prisma.config.ts`).
4. From the repo root, with `apps/admin/.env` in place:
   ```
   npm install
   npm run db:generate
   npm run db:migrate     # applies migrations over DIRECT_URL
   npm run db:seed        # optional: demo data + seeded logins
   ```
5. Start the apps as usual. Tables are all prefixed `gg_` in the public schema.

Do not commit real connection strings to the repo.
