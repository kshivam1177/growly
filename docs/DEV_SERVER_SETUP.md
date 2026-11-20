# Growly — Development Server Setup

Follow this top to bottom on a fresh machine. Every step has an **expected
result** — if yours differs, stop and check the troubleshooting section (§10)
before continuing. This exact flow was executed and verified during the E2E
pass (see `docs/E2E_TEST_REPORT.md`).

> **Which database path?** Local Postgres is the supported MVP path (this
> document). Supabase is an optional later move that changes only
> `DATABASE_URL` / `DIRECT_URL` — see `docs/SUPABASE_SETUP.md`. The two
> documents overlap on purpose: follow this one first.

## 1. Prerequisites

- **Node.js 20+** and npm 10+ (verified with Node 24).
- **Postgres 16** — either:
  - the repo's `docker-compose.yml` (image `postgres:16-alpine`, database
    `growly`, user/password `growly`/`growly`, port **5432**), or
  - a locally installed Postgres 16 with a `growly` database and a `growly`
    login role that owns it (for authoring migrations the role also needs
    `CREATEDB`, for Prisma's shadow database).
- Ports **3000** (admin app + API) and **3001** (web app) free.

**Expected:** `node --version` prints v20+; `psql --version` prints 16.x (or
`docker compose version` works).

## 2. Get the code & install

```bash
cd growly
npm install            # npm workspaces: installs both apps + shared package
```

**Expected:** install completes; `node_modules/` exists at the repo root.

> If an install fails inside `@prisma/engines` postinstall (flaky networks
> can interrupt the engine binary download), re-run `npm install`, or run
> `npm install --ignore-scripts` and then `npm run db:generate` — Prisma
> downloads the schema engine on first use.

## 3. Environment files

### 3a. `apps/admin/.env` (copy from `apps/admin/.env.example`)

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Pooled Postgres URL used by the running app. Local default: `postgresql://growly:growly@localhost:5432/growly` |
| `DIRECT_URL` | Direct (non-pooled) Postgres URL used **for migrations** — migrations bypass the pooler because poolers cannot run migration DDL. Locally, set it to the same value as `DATABASE_URL`. On Supabase/Neon use the direct URL (see SUPABASE_SETUP.md). |
| `JWT_SECRET` | Secret signing session + preview tokens. Use a long random string (32+ characters). **Production boot refuses the built-in development default and any value under 32 characters**, with an error naming this variable. |
| `TELEGRAM_BOT_TOKEN` | Platform Telegram bot token (from BotFather). Leave empty to disable Telegram sending — leads are still saved and the skip is logged. See the design doc §8 for the full Telegram onboarding workflow. |
| `APP_BASE_DOMAIN` | Root domain merchant subdomains hang off in production (`getgrowly.in`). Locally: `localhost`. |
| `WEB_APP_URL` | Base URL of apps/web. Used for admin preview links + API CORS. Locally: `http://localhost:3001`. |

There is deliberately **no `APP_PORT`**: the admin app serves on the Next.js
default port 3000.

### 3b. `apps/web/.env.local` (copy from `apps/web/.env.example`)

| Variable | Meaning |
|---|---|
| `API_BASE_URL` | Server-side URL of the admin API, used for SSR schema fetches. Locally: `http://localhost:3000`. |
| `NEXT_PUBLIC_API_BASE_URL` | Browser-side API URL — the lead form posts here, so it must be reachable from visitors' browsers. Locally: `http://localhost:3000`. |
| `APP_BASE_DOMAIN` | Same root domain as admin (`localhost` locally). Used for subdomain routing. |

**Expected:** both files exist. Business configuration is **not** in env —
it lives in the database (`gg_platform_settings`, merchant settings) by
design.

## 4. Start Postgres

```bash
docker compose up -d     # if using Docker Postgres (skip for local installs)
```

**Expected:** `docker compose ps` shows the db container up (or your local
Postgres answers `pg_isready`).

## 5. Database: backup point, migrate, seed

**The supported migration path is `prisma migrate deploy`** (applies the
committed migrations in `apps/admin/prisma/migrations/`). `npm run db:migrate`
runs `prisma migrate dev`, which is for *authoring* new migrations on a dev
database. `prisma db push` is **local-scratch only** — never use it on a
database you care about.

**Rollback rule:** before migrating a database that holds data you care
about, take a backup. A bad migration is rolled back by restoring that
backup (commands below) — or, for a code-only problem, by reverting the code
with git. There is no automatic down-migration.

```bash
# 1) Backup first (skip on a brand-new empty database)
pg_dump "postgresql://growly:growly@localhost:5432/growly" > growly-backup-$(date +%F).sql
#    Rollback, if ever needed:
#    psql "postgresql://growly:growly@localhost:5432/growly" < growly-backup-<date>.sql

# 2) Generate the Prisma client, apply migrations, seed
npm run db:generate
cd apps/admin && npx prisma migrate deploy && cd ../..
npm run db:seed
```

**Expected:** migrate reports all migrations applied; `\dt` in the database
shows only `gg_`-prefixed application tables (plus `_prisma_migrations`);
the seed prints `Seed complete:` with the two seeded logins.

### Seeded logins (local dev only)

| Role | Email | Password |
|---|---|---|
| Super admin | admin@getgrowly.local | GrowlyAdmin@123 |
| Demo merchant admin (Glow & Grace) | demo@getgrowly.local | GrowlyDemo@123 |

The single source for these values is `apps/admin/prisma/seed.ts`. Under
`NODE_ENV=production` the seed refuses these known passwords unless
`SEED_PASSWORD_SUPER_ADMIN` / `SEED_PASSWORD_DEMO_ADMIN` are set.

## 6. Run (development)

```bash
npm run dev:admin        # terminal 1 — http://localhost:3000
npm run dev:web          # terminal 2 — http://localhost:3001
```

The admin app serves on port **3000** because that is the Next.js default
(its package scripts set no port); the web app serves on **3001** because
its dev/start scripts pass `-p 3001`.

**Expected:** both commands report "Ready" with no env errors.

## 7. Run (production mode)

```bash
npm run build                        # builds BOTH apps
npm run start -w @growly/admin       # :3000
npm run start -w @growly/web         # :3001 (second terminal)
```

**Expected:** open —

- Admin portal: http://localhost:3000/admin/login
- Demo parlour site: http://localhost:3001/site/glow-grace
- Schema API: http://localhost:3000/api/v1/public/sites/glow-grace/schema
  (JSON with `schemaVersion: 1` and sections hero → leadForm)

## 8. Step 1 after first login: rotate both seeded passwords

Do this before anyone else uses the machine. Log in as each seeded user and
change the password via the API (there is no settings UI for it yet):

```bash
# Demo merchant admin (repeat with the super admin login for that account)
curl -c /tmp/growly-cookies.txt -X POST http://localhost:3000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@getgrowly.local","password":"GrowlyDemo@123"}'
curl -b /tmp/growly-cookies.txt -X POST http://localhost:3000/api/v1/auth/change-password \
  -H 'Content-Type: application/json' \
  -d '{"currentPassword":"GrowlyDemo@123","newPassword":"<your-new-password>"}'
```

**Expected:** both calls return 200; logging in with the old password now
fails, the new one works. (Deactivating a user entirely is also possible:
super admin → `PATCH /api/v1/users/<id>/status` with `{"isActive": false}` —
it takes effect on that user's next request.)

## 9. Working with Telegram lead alerts (optional)

Until a bot token exists, every lead logs a SKIPPED notification row — that
is expected behaviour, not an error. To go live: owner creates the bot via
BotFather → token into `TELEGRAM_BOT_TOKEN` → merchant messages the bot once
→ chat id read from the bot's `getUpdates` → merchant admin pastes the chat
id into Site & Theme → Lead alerts and enables Telegram. Full workflow:
design doc §8.

## 10. Troubleshooting

- **DB connection errors (`P1001`, "Can't reach database server")** —
  Postgres isn't running, or `DATABASE_URL`/`DIRECT_URL` don't match your
  local user/password/db. Check `docker compose ps` or your Postgres
  service, and test with `psql "<DATABASE_URL>" -c 'select 1'`.
- **Port already in use (EADDRINUSE 3000/3001)** — stop the other process
  (`lsof -i :3000`) or start on another port
  (`npm run dev -w @growly/admin -- -p 3002`) and update `WEB_APP_URL` /
  `API_BASE_URL` to match.
- **Admin refuses to start, error names `JWT_SECRET`** — production mode
  (`next start`) refuses the development default secret and values under
  32 characters. Set a fresh random `JWT_SECRET` (32+ chars) in
  `apps/admin/.env` and restart.
- **Preview shows the published site, or "Invalid or expired preview
  token"** — preview tokens expire after **15 minutes** and are tied to
  one merchant. Go back to Admin → Site Preview and click "Show draft
  preview" again to mint a fresh token.
- **Demo site shows "taking a short break"** — the web app couldn't get a
  usable schema: admin app not running, `API_BASE_URL` wrong, or the
  merchant is disabled (the schema API then returns 410 `SITE_GONE` on
  purpose). Check the schema URL in §7 directly.
- **Leads arrive but no Telegram message** — check Admin → Leads →
  Notifications for the SKIPPED row; its detail names the reason. Check
  the three skip reasons **in this order**: (1) Telegram disabled for the
  merchant (Site & Theme → Lead alerts toggle), (2) no `telegramChatId`
  configured for the merchant, (3) `TELEGRAM_BOT_TOKEN` not configured on
  the platform. A FAILED row can be re-sent with the Retry button after
  fixing the cause.
- **`prisma generate` engine download fails** — network interruption on
  the schema-engine binary; simply re-run `npm run db:generate`.
- **Seed refuses to run in production** — by design: set
  `SEED_PASSWORD_SUPER_ADMIN` and `SEED_PASSWORD_DEMO_ADMIN` to strong
  passwords and re-run; those become the seeded accounts' passwords.
