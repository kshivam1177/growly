# Growly — Agent & Developer Conventions

Growly is a monorepo with **two deployable Next.js apps + one shared package**:

- `apps/admin` — backend + admin portal (source of truth): `/api/v1/**`, layered
  backend (controllers → services → repositories → Prisma/Postgres), RBAC admin UI,
  audit log, Telegram lead notifications.
- `apps/web` — pure frontend for merchant customer sites. No DB, no business
  logic. Renders a versioned JSON **site schema** fetched from the admin API.
- `packages/shared` (`@growly/shared`) — the contract: site-schema types,
  section types, theme palettes, font-pair registry, roles/statuses/constants.
  Both apps import it; the contract must never be duplicated in an app.

## Non-negotiable rules

1. **Merchant naming.** The entity is a *Merchant* (never "tenant"). DB foreign
   keys are `merchant_id`; Prisma model is `Merchant`; JWT claim is `merchantId`.
2. **Table prefix.** Every table is prefixed `gg_` via `@@map("gg_...")` in
   `prisma/schema.prisma`. Model names stay clean (Merchant, Lead, …).
3. **Merchant scope comes from the JWT, server-side, always.** Services and
   repositories scope by `actor.merchantId` from the verified session token.
   A `merchant_id`/`merchantId` sent by a client is NEVER trusted for scoping —
   super admins name a merchant explicitly in service calls; merchant admins
   are pinned to their own. All Prisma access lives in repositories; use the
   merchant-scoped base repository pattern so scoping can't be forgotten.
4. **Layering.** Route handlers (thin) → controllers (parse/validate/shape) →
   services (business logic, audit writes, notifications) → repositories
   (Prisma only) → models. No Prisma in controllers or components. No business
   logic in route files.
5. **Audit log.** Every create/update/delete/status-change goes through
   `AuditService` inside the service layer (actor, role, merchant, entity,
   action, old/new values, ip, user-agent). Never audit from route handlers.
6. **Env rule.** `process.env` is read ONLY in each app's central env helper
   (`apps/admin/src/lib/env.ts`, `apps/web/src/lib/env.ts`). Env = infra and
   secrets only (DATABASE_URL, DIRECT_URL, JWT_SECRET, TELEGRAM_BOT_TOKEN,
   domains/URLs). Business configuration belongs in the DB
   (`gg_platform_settings`, merchant columns) — if you're adding an env var
   for something a merchant/admin should control, stop and put it in the DB.
7. **Config rule.** Shared constants (palettes, font pairs, section lists,
   roles, lead statuses, channel keys) live in `packages/shared` — never as
   literals scattered in components.
8. **Theme = safe presets.** Merchants pick palette + font pair + hero style
   from the shared registries. No freeform colours, fonts or CSS anywhere.
9. **API is public-contract.** All backend functionality is exposed under
   `/api/v1/**`, JWT-secured (except explicitly public site endpoints), and
   the admin UI consumes the same API — no private backdoors.
10. **Schema-driven frontend.** apps/web renders only what the site schema
    says, through the (templateId, sectionType) component registry. Unknown
    section types are skipped. Backend changes that alter the schema must
    bump/check `SCHEMA_VERSION` in `packages/shared/src/schema.ts`.

## Playbooks (docs/agent-skills/)

- `add-a-module.md` — new backend entity end to end
- `add-a-template.md` — new site template in apps/web
- `add-a-section-type.md` — new schema section (backend + web + admin)
- `add-a-notification-channel.md` — e.g. WhatsApp (phase 1.5)
- `database-change.md` — schema/migration changes incl. gg_ prefix + Supabase notes

## Known inert scaffolding (do not mistake for working features)

- `MERCHANT_STAFF` role, the `permissions` array and the `PERMISSIONS`
  catalogue are carried so staff accounts need no schema change later.
  **Permissions are carried, never checked** in the MVP, and no staff
  account may be created until real permission checks exist.
- The `testimonials` section type is reserved in the schema contract with
  **no backend producer** (decision D5(b)) — do not wire it to data
  without its own design.
- Audit writes are best-effort by decision D6(b): a failed audit write is
  logged to console and never rolls back the mutation. Do not describe
  the audit log as complete proof in docs or UI copy.
