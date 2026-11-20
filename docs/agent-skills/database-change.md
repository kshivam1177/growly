# Playbook: Database change

1. Edit `apps/admin/prisma/schema.prisma`. Conventions: clean model names,
   `@@map("gg_<table>")` on every model, snake_case `@map` on columns,
   `merchant_id` on every merchant-owned table, relations with sensible
   `onDelete` (Cascade from Merchant; SetNull where history must survive).
2. Generate the client: `npm run db:generate` (repo root).
3. Create/apply a migration: `npm run db:migrate` (uses DIRECT_URL when set —
   migrations must not run through a pooled connection).
4. Update the seed (`apps/admin/prisma/seed.ts`) if defaults/demo data change;
   keep seeds idempotent (upserts / skipDuplicates).
5. Supabase/Neon: no code changes — only DATABASE_URL (pooled) + DIRECT_URL
   (direct) env values. See docs/SUPABASE_SETUP.md.
6. Never edit a shipped migration; add a new one.
