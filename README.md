# Growly — branded websites for local beauty parlours

Growly gives local beauty parlours a branded single-page website they fully
control (services, gallery, offers, look & feel via safe presets) and turns
visitors into enquiries that land in the parlour's admin — and on Telegram.

**Product name:** Growly · **Domain (planned):** getgrowly.in, parlour sites
at `<parlour>.getgrowly.in` · **First niche:** beauty parlours · **MVP status:**
built and end-to-end tested locally (see `docs/E2E_TEST_REPORT.md`).

## Monorepo layout

```
growly/
├── apps/
│   ├── admin/   Project 1 — backend + admin portal (source of truth)
│   │   ├── src/app/api/v1/**        versioned REST API (JWT-secured + public site API)
│   │   ├── src/app/admin/**         RBAC admin UI (super admin + merchant admin, one login)
│   │   ├── src/server/              controllers → services → repositories (layered)
│   │   ├── prisma/                  schema (gg_-prefixed tables) + seed
│   │   └── src/lib/                 env helper (only place env is read), auth/JWT, Prisma
│   └── web/     Project 2 — pure frontend for merchant customer sites
│       └── renders a JSON site schema fetched from the admin API (no DB access)
├── packages/shared/   @growly/shared — schema contract, palettes, font pairs, constants
├── docs/              E2E report, Supabase setup, dev-server setup, agent-skill playbooks
├── docker-compose.yml Postgres for local dev (if Docker is available)
└── AGENTS.md          conventions every contributor/agent must follow
```

## How it works

- **One Postgres, shared schema.** Every merchant-owned row carries
  `merchant_id`; all tables are prefixed `gg_`. Merchant admins are scoped to
  their own merchant **server-side from the JWT** — never from client input.
- **Schema-driven sites.** The backend composes a versioned JSON document
  (`GET /api/v1/public/sites/:slug/schema`, `schemaVersion: 1`) describing the
  merchant, theme preset choices and ordered sections with resolved content.
  `apps/web` renders it through a (templateId, sectionType) component
  registry — new templates are a frontend-only change.
- **Draft preview.** Admin → Site Preview issues a short-lived (15 min)
  signed preview token carrying unsaved theme/template overrides; the web app
  passes it to the schema endpoint and renders the draft (with a "Draft
  preview" banner). Nothing goes live until Site & Theme → **Save & Publish**.
- **Leads.** Public form → `POST /api/v1/public/sites/:slug/leads` → saved to
  `gg_leads` → notification fan-out (pluggable channels; Telegram implemented,
  graceful no-op + `gg_notification_logs` row when unconfigured). The endpoint
  is rate-limited per (IP, slug) with a honeypot field; failed notification
  attempts can be re-driven from Admin → Leads → Notifications. WhatsApp
  notifications are phase 1.5 and intentionally not built.

## Quick start

Full, verified instructions: **docs/DEV_SERVER_SETUP.md**. Short version:

```bash
docker compose up -d            # or use any local Postgres 16
cp apps/admin/.env.example apps/admin/.env
cp apps/web/.env.example apps/web/.env.local
npm install
npm run db:generate
npm run db:migrate              # prisma migrate dev (uses DIRECT_URL)
npm run db:seed
npm run dev:admin               # http://localhost:3000  (admin + API)
npm run dev:web                 # http://localhost:3001  (merchant sites)
```

Demo site: http://localhost:3001/site/glow-grace

**Database changes** go through committed migrations: `prisma migrate deploy`
applies them (this is the supported path on any shared/dev-server database);
`prisma migrate dev` authors new ones. `prisma db push` is local-scratch
only — never use it on a database you care about. Before migrating a database
with real data, take a backup (`pg_dump`) — rollback means restoring that
backup (see docs/DEV_SERVER_SETUP.md, step 5).

### Seeded logins (local dev only)

| Role | Email | Password |
|---|---|---|
| Super admin | admin@getgrowly.local | GrowlyAdmin@123 |
| Demo merchant admin | demo@getgrowly.local | GrowlyDemo@123 |

> The seed file (`apps/admin/prisma/seed.ts`) is the single source for these
> values. **Step 1 after your first login on any shared machine: rotate both
> passwords** (docs/DEV_SERVER_SETUP.md, step 8). In production the seed
> refuses these known passwords unless `SEED_PASSWORD_SUPER_ADMIN` /
> `SEED_PASSWORD_DEMO_ADMIN` env values are supplied.

## Out of scope for this MVP

WhatsApp lead notifications (phase 1.5), sub-admin/staff accounts (schema is
ready via roles + permissions), additional templates and niches, custom
domains per merchant, domain purchase, GitHub push, live deployment.
