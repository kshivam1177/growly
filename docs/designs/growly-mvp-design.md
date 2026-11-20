# Growly MVP — Design

*   **Author:** Growly project (owner: Navnit; drafted by the EGM Elephant agent from the owner's recorded decisions and the current code in this repo)
*   **Status:** EGM Goldfish review complete (121 findings, `docs/egm/goldfish-review.md`); resolved into the implementation plan `docs/designs/growly-mvp-plan.md`, which has been implemented and re-verified (see `docs/E2E_TEST_REPORT.md`). Owner decisions D1–D8 in plan §2 were still open at handover; the defaults applied are recorded in the E2E report.
*   **Date:** 2026-11-20

--------------------------------------------------------------------------------

## Contents

[Overview](#overview) · [The Problem](#the-problem) · [Goals](#goals) ·
[Non-Goals](#non-goals) · [Open Questions](#open-questions) ·
[Critical User Journeys](#critical-user-journeys-cujs) ·
[Technical Plan](#technical-plan-architecture) ·
[Alternatives Considered](#alternatives-considered) ·
[Non-Functional Requirements](#non-functional-requirements) ·
[Detailed Implementation Plan](#detailed-implementation-plan) ·
[Current Implementation Status](#current-implementation-status-annex) ·
[Verification Plan](#verification-plan)

## Overview

Growly is a multi-tenant service that gives a local vendor a branded
single-page website and an admin portal to run it. The MVP serves one trade:
beauty parlours. The owner of the platform (the super admin) onboards a
parlour, the parlour owner (merchant admin) edits services, prices, photos,
offers and the look of the site from the same portal, and visitors on the
public site send enquiries through a lead form. Each lead is stored in the
database and pushed to the parlour on Telegram.

The system is a monorepo with two Next.js apps and one shared package:

*   `apps/admin` — the admin portal and the whole backend (`/api/v1/**`,
    Prisma, Postgres). This is the source of truth.
*   `apps/web` — a pure frontend. It holds no database and no business rules.
    It asks the backend for a JSON document (the site schema) and renders it.
*   `packages/shared` (`@growly/shared`) — the contract between the two apps:
    site-schema types, section types, colour palettes, font pairs, roles,
    statuses and other shared constants. Neither app may copy these
    definitions locally.

## The Problem

A small parlour's customers find it through Google Maps, Instagram, or word
of mouth, but the parlour has no page of its own that lists services and
prices and turns a visit into an enquiry. Building and maintaining a normal
website is too costly and too technical for the vendor, and a general website
builder gives the vendor enough rope to break the design.

Growly's answer is a rented, managed page: the vendor controls content and
picks the look from fixed presets, and cannot change layout code. The
product is sold on the feeling of control — the vendor can restyle the site
when they want — inside guard rails that keep every site presentable.

## Goals

*   One template, `parlour-classic`, that renders a complete parlour site:
    hero, offers, about, services with INR prices, gallery, contact/timings,
    and a lead form, plus a WhatsApp chat bubble (`wa.me` link) when the
    merchant has a WhatsApp number.
*   One portal for both roles. Super admin manages all merchants. Merchant
    admin manages only their own merchant. The server, not the browser,
    decides which merchant a request may touch.
*   Safe-preset control: palette (5 presets), font pair (3 presets), hero
    style (3 presets), animations on/off, sections on/off and reordered.
    No freeform colour, font, or CSS input anywhere. (Template *choice*
    arrives with the second template; the MVP ships one template,
    `parlour-classic`.)
*   Preview before publish for look-and-feel changes, through an iframe in
    the admin that renders the real frontend with a draft applied.
*   Lead capture: a public form (name, phone, optional service, optional
    preferred date/time, message) writes a lead row, then notifies the
    merchant through pluggable channels. Telegram is the only channel in the
    MVP. Every send attempt is logged.
*   An audit log of create, update, delete, status change and login
    actions, with actor, role, merchant, entity, action, and old and new
    values. Audit writes are **best-effort** (decision D6(b)): they are
    written from the service layer on every mutation, but a failed audit
    write is logged to the console and does not roll back the mutation.
    The log is a faithful operational trail, not a proof of completeness.
*   A seeded demo merchant, "Glow & Grace Beauty Parlour" (slug
    `glow-grace`), with realistic services, prices, gallery and offers, so
    the product can be shown to a prospect without a real customer's data.
*   The whole system runs and is tested end to end against a local Postgres,
    with a written E2E report, and a dev-server setup document so the owner
    can repeat the setup on his own machine.

## Non-Goals

*   WhatsApp lead *notifications* (sending the lead to the owner's WhatsApp
    from a central Meta WhatsApp Business number). This is phase 1.5 and
    starts only when a real customer is interested. The WhatsApp chat bubble
    on the public site is in scope; it is a plain `wa.me` link and sends
    nothing from the server.
*   Email notifications. Not in the MVP.
*   Merchant sub-admins (staff accounts with per-area permissions). The data
    model carries a `MERCHANT_STAFF` role and a permissions array so this
    needs no schema change later, but no staff login flow or permission
    check is built in the MVP.
*   Templates beyond `parlour-classic`, and trades beyond beauty parlours.
*   Freeform page building (drag-and-drop, custom CSS, custom fonts).
*   Online payments, booking calendars, and customer accounts.
*   Buying the domain (`getgrowly.in`) or deploying to production. The MVP
    is handed over as code that runs locally and on the owner's dev server.

## Open Questions

*   **Q1 — Draft depth.** The decided product behaviour is "preview before
    publish". The current build previews only look-and-feel (template,
    palette, font pair, hero style, animations) through a stateless token,
    and every saved change — content or look — goes live at once. A full
    draft state (content edits held back until a Publish action) is not
    built. Does the MVP need a stored draft for content too, or is
    theme-only preview plus immediate content publishing acceptable for the
    first paying parlours? (See Technical Plan §7 for the options.)
*   **Q2 — Pricing.** Setup fee and monthly price are undecided. No billing
    code depends on this yet, but onboarding copy will.
*   **Q3 — Telegram bot token.** Live lead alerts need a bot token from the
    owner (BotFather). Until it exists, E2E tests can only prove the
    "not configured → logged as SKIPPED" path and, with a test chat id, the
    send path.
*   **Q4 — External API access.** The API is specified as usable from
    outside the app with JWT security. The current build authenticates the
    admin API with a session cookie only; there is no `Authorization:
    Bearer` path for non-browser clients. Is a bearer-token path required
    for the MVP, or is cookie auth plus the public site endpoints enough
    until a real external consumer exists?
*   **Q5 — Testimonials.** The schema and the template both define a
    `testimonials` section type, but there is no testimonials data anywhere
    in the backend, so the section can never appear. Keep the type reserved,
    or remove it from the MVP contract?
*   **Q6 — GitHub repository.** The owner will provide a repository for the
    code handover. Until then the code lives in the build workspace.

## Critical User Journeys (CUJs)

### CUJ 1: Super admin onboards a parlour

*   **Given**: The super admin is logged in to the portal. The parlour does
    not exist yet.
*   **When**: The super admin creates a merchant (name, slug, city, phone)
    and the first merchant admin account (email, password) in one action.
*   **Then**: The merchant exists with default sections and the default
    template/palette/font. The merchant admin can log in. A CREATE entry for
    the merchant is in the audit log.

### CUJ 2: Merchant admin restyles and republishes the site

*   **Given**: A merchant admin is logged in. The live site uses palette A.
*   **When**: The admin opens Site Preview, picks palette B and a different
    font pair, and views the draft in the iframe (desktop and mobile width).
    The admin then applies the same choices under Site & Theme and saves.
*   **Then**: Before the save, the public site still shows palette A and the
    draft exists only inside the tokenised preview. After the save, the
    public site shows palette B. The change is in the audit log with old and
    new values.

### CUJ 3: Visitor sends an enquiry

*   **Given**: The merchant's site is live and active.
*   **When**: A visitor submits the lead form with name, phone, a service,
    and a preferred date/time.
*   **Then**: A row exists in `gg_leads` with status NEW. One notification
    log row per registered channel exists in `gg_notification_logs`
    (SENT, FAILED, or SKIPPED with a reason). The merchant admin sees the
    lead in the portal and can move it through CONTACTED / BOOKED / DONE /
    LOST; each status change is audited.

### CUJ 4: Merchant admin cannot reach another merchant's data

*   **Given**: Two merchants exist. A merchant admin of merchant A is logged
    in.
*   **When**: The admin's browser sends requests for merchant B's services,
    leads, or settings — by changing an id or a `merchantId` parameter.
*   **Then**: Every id-based cross-scope request returns **404** (pinned:
    a foreign id is indistinguishable from a nonexistent one); role-gated
    collections return 403. No data from merchant B is returned or
    modified. Scoping comes from the verified session token, never from
    a client-supplied merchant id.

### CUJ 5: Backend outage does not blank live sites

*   **Given**: A merchant site has been rendered at least once by
    `apps/web`.
*   **When**: The admin API stops responding.
*   **Then**: `apps/web` serves the last known good schema for that merchant
    (stale content) instead of an error page, until the API returns.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

### 1. System layout

```text
Visitor browser ──► apps/web (Next.js, port 3001)
                      │  GET /api/v1/public/sites/:slug/schema
                      │  POST /api/v1/public/sites/:slug/leads
                      ▼
Admin browser ────► apps/admin (Next.js, port 3000)
                      │  /admin/** portal (cookie session)
                      │  /api/v1/** controllers → services → repositories
                      ▼
                    Postgres (one database, gg_ tables)
                      ▲
Telegram Bot API ◄── notification service (per-lead fan-out, logged)
```

Merchant sites are addressed by subdomain — `<slug>.<base-domain>` rewrites
to `/site/<slug>` in `apps/web` middleware — and by path `/site/<slug>`,
which is what local development uses. The admin app serves no merchant
sites.

### 2. Layering inside apps/admin

Route handlers are thin files that delegate to controllers. Controllers
parse and validate input (zod), call one service, and shape the response
(`{ data }` on success, `{ error }` with a mapped status on failure).
Services hold business rules, write audit entries, and trigger
notifications. Repositories are the only code that talks to Prisma. A
merchant-scoped base repository builds the `merchant_id` filter from the
actor taken from the verified session, and asserts scope on id-based reads.

The public site endpoints use a **dedicated public repository**
(`public.repository.ts`): no actor exists on that path and none is
fabricated. Every public query takes the merchant id resolved server-side
from the slug and puts it in the `where` clause, so merchant isolation on
the public surface is a property of the code path, not of a convention.
(An earlier draft of this section described a synthetic "public" actor;
that pattern was removed by plan step 1.1.)

### 3. Data model

One Postgres database, shared schema. Every table name carries the `gg_`
prefix, set with `@@map` in `apps/admin/prisma/schema.prisma`; Prisma model
names stay unprefixed. Every merchant-owned row carries `merchant_id`.

| Table | Holds | Notes |
| --- | --- | --- |
| `gg_merchants` | Merchant profile, contact details, theme preset keys, section settings (JSON), Telegram settings, `is_active` | `slug` unique. Sections stored as `[{key, enabled}]` in display order. |
| `gg_users` | Login accounts | `role` ∈ SUPER_ADMIN / MERCHANT_ADMIN / MERCHANT_STAFF. `merchant_id` null for super admin. `permissions` string array, unused for admins. |
| `gg_services` | Services with INR price (integer rupees), duration, category | Indexed on `merchant_id`. |
| `gg_gallery_items` | Gallery image URLs + captions | Image hosting is out of scope; URLs only in the MVP. |
| `gg_offers` | Offers with optional `valid_until` | Indexed on `merchant_id`. |
| `gg_leads` | Enquiries: name, phone, optional service, optional preferred datetime, message, status, source | Indexed on (`merchant_id`, status). Status ∈ NEW / CONTACTED / BOOKED / DONE / LOST. |
| `gg_notification_logs` | One row per channel per lead: channel key, SENT / FAILED / SKIPPED, detail text | |
| `gg_audit_logs` | Actor, role, merchant (nullable = platform-level), entity type/id, action, old/new values (JSON), ip, user agent, timestamp | Actions ∈ CREATE / UPDATE / DELETE / LOGIN / STATUS_CHANGE. |
| `gg_platform_settings` | Platform key-value config (name, support email, default channels, maintenance flag) | Business config lives here and on merchant rows, not in env. |

Deletes cascade from merchant to its content, leads and logs — except
audit logs, whose merchant and actor links are SetNull so the trail
survives removal (step 5.2). There is no merchant delete in the product;
the super admin disables a merchant (`is_active = false`), which also
takes its public site and lead form down: the schema endpoint returns
**410 `SITE_GONE`** (a tombstone, so the web app stops serving its cached
copy — step 2.3) and lead submission returns 404.

### 4. API surface (`/api/v1`)

All responses are JSON. Admin endpoints require the session cookie; public
endpoints require no auth and are CORS-open only to the configured web app
origin.

Super admins select a merchant with `?merchantId=` on **all** scoped
endpoints (lists, creates, and the single-merchant read/update); for
merchant admins the parameter is ignored — their scope is pinned to the
JWT. List endpoints (`/merchants`, `/leads`, `/audit-logs`) accept
`?page=` / `?pageSize=` (default 50, max 200) and return
`{ items, total, page, pageSize }`.

Write-endpoint payloads (all validated with zod; invalid input is a 422,
never a 500):

| Endpoint | Payload |
| --- | --- |
| `POST /merchants` | `{ name, slug, adminEmail, adminPassword, adminName?, city?, phone? }` — slug must match `[a-z0-9-]+` and not be a reserved slug (`admin`, `www`, `api`, `app`, `support`, `mail`, `getgrowly`, `growly`). |
| `PUT/PATCH /merchant` | Any subset of the allow-listed merchant fields (profile text, contact fields, `telegramChatId`, `telegramEnabled`, `templateId`, `themePalette`, `fontPair`, `heroStyle`, `animationsEnabled`, `sections: [{ key, enabled }]`). Preset values must be keys of the shared registries; image URLs must be on an allowed host. |
| `POST /services` | `{ name, price (integer ≥ 0), description?, durationMins?, category?, imageUrl?, isActive?, sortOrder? }` |
| `PUT/PATCH /services/:id`, `/gallery/:id`, `/offers/:id` | Any subset of the create fields. Gallery: `{ imageUrl, caption?, sortOrder? }` (host allow-list enforced). Offers: `{ title, description?, validUntil?, isActive?, sortOrder? }`. Both verbs are accepted; PATCH is canonical. |
| `PATCH /leads/:id` | `{ status }` — one of NEW / CONTACTED / BOOKED / DONE / LOST. |
| `DELETE /leads/:id` | No body. Merchant admin (own merchant) or super admin; audited. |
| `POST /preview/token` | `{ merchantId?, templateId?, paletteId?, fontPairId?, heroStyle?, animations? }` — preset keys validated against the registries. |
| `POST /auth/change-password` | `{ currentPassword, newPassword (min 8) }` |
| `PATCH /users/:id/status` | `{ isActive: boolean }` — super admin only, audited. |
| `POST /notifications/:id/retry` | No body. Re-sends that log row's channel for its lead and writes a new log row. |
| `POST /public/sites/:slug/leads` | `{ name, phone, serviceId?, preferredDateTime?, message? }` (+ honeypot field, see §8). |

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `POST /auth/login` | none | Verify email + password (bcrypt), write LOGIN audit entry, set session cookie (JWT, 7 days). |
| `POST /auth/logout` | session | Clear the session cookie. |
| `GET /auth/me` | session | Current actor from the token. |
| `GET /merchants` | super admin | List merchants. |
| `POST /merchants` | super admin | Create merchant + first merchant admin. |
| `GET /merchant` | session | Read the actor's merchant (super admin names one by `?merchantId=`). |
| `PUT /merchant` | session | Update merchant profile/theme/sections (allow-listed fields only). |
| `PATCH /merchants/:id/status` | super admin | Enable/disable a merchant. |
| `GET/POST /services`, `PUT/DELETE /services/:id` | session, scoped | Service CRUD. |
| `GET/POST /gallery`, `PUT/DELETE /gallery/:id` | session, scoped | Gallery CRUD. |
| `GET/POST /offers`, `PUT/DELETE /offers/:id` | session, scoped | Offer CRUD. |
| `GET /leads` | session, scoped | Lead list, paginated (super admin without a merchant sees all). |
| `DELETE /leads/:id` | session, scoped | Delete a lead (audited). |
| `GET /notifications` | session, scoped | Notification attempt list. |
| `POST /notifications/:id/retry` | session, scoped | Re-drive one notification attempt. |
| `PATCH /leads/:id` | session, scoped | Change lead status (audited). |
| `GET /audit-logs` | session, scoped | Audit list, paginated (merchant admin sees own merchant only). |
| `POST /auth/change-password` | session | Change own password (audited, no password material logged). |
| `PATCH /users/:id/status` | super admin | Activate/deactivate a user (audited; effective on the next request). |
| `GET/PATCH /platform-settings` | super admin only (reads and writes) | Platform config in the DB. |
| `POST /preview/token` | session, scoped | Issue a 15-minute preview token carrying theme overrides; returns the iframe preview URL. |
| `GET /public/sites/:slug/schema` | none | The site schema document. `?preview=<token>` applies draft theme overrides and marks the document as preview. |
| `POST /public/sites/:slug/leads` | none | Validate and store a lead; trigger notifications. Returns the lead id. |

Error mapping is centralised: FORBIDDEN → 403, NOT_FOUND → 404 (all
cross-scope id access is 404 — a foreign id is indistinguishable from a
nonexistent one), MERCHANT_SCOPE_REQUIRED → 400, validation → 422,
unauthenticated → 401, RATE_LIMITED → 429, anything else → 500. The public
schema endpoint additionally returns 410 `{ error: "Site unavailable",
code: "SITE_GONE" }` for a merchant that does not exist or is disabled
(preview-token access excepted).

### 5. The site schema contract

`GET /public/sites/:slug/schema` returns the only contract between backend
and frontend:

```json
{
  "schemaVersion": 1,
  "merchant": { "name": "...", "slug": "...", "tagline": "...", "phone": "...",
                "whatsappNumber": "...", "address": "...", "city": "..." },
  "templateId": "parlour-classic",
  "theme": { "paletteId": "rosewood", "fontPairId": "classic-serif",
             "heroStyle": "editorial", "animations": true },
  "sections": [
    { "id": "hero-0", "type": "hero", "visible": true, "order": 0, "props": { } }
  ],
  "preview": true
}
```

Per-section props catalogue (typed as a discriminated union in
`packages/shared/src/schema.ts` — one props interface per section type):

| Section type | Props |
| --- | --- |
| `hero` | `{ name, tagline, heroImageUrl, logoUrl, phone, whatsappNumber, city }` (strings, nullable except `name`) |
| `offers` | `{ offers: [{ id, title, description, validUntil }] }` |
| `about` | `{ about, city }` |
| `services` | `{ services: [{ id, name, description, price (INR integer), durationMins, category, imageUrl }] }` |
| `gallery` | `{ items: [{ id, imageUrl, caption }] }` |
| `testimonials` | `{ quotes: [{ text, author? }] }` — **reserved (decision D5(b)): part of the contract, but no backend producer emits it in the MVP; there is no testimonials data source.** |
| `contact` | `{ address, city, phone, email, timingsText, googleMapsUrl, whatsappNumber }` |
| `leadForm` | `{ services: [...] }` (same service shape as `services`) |

Stored→emitted mapping: the merchant's stored section settings
(`[{ key, enabled }]` in display order) are walked in stored order. Each
stored item emits its section(s) with consecutive `order` values and
`id = "${type}-${order}"`; the stored item's `enabled` becomes the emitted
section's `visible`. The stored `visit` item emits **two** sections —
`contact` then `leadForm` — both taking the stored item's `enabled`.

Rules of the contract:

*   `schemaVersion` lives in `packages/shared` (`SCHEMA_VERSION`). Breaking
    changes bump it. Tolerance rule: `apps/web` skips section types it
    does not know, so an older frontend tolerates newer *section types*;
    it does **not** tolerate a higher `schemaVersion` — such a document is
    treated as a failed fetch (last-known-good fallback, or the
    unavailable page).
*   Section types: `hero`, `offers`, `about`, `services`, `gallery`,
    `testimonials`, `contact`, `leadForm`. The backend composes sections
    from the merchant's stored section settings; the admin-facing section
    keys are `hero`, `offers`, `about`, `services`, `gallery`, `visit`,
    where `visit` composes into both `contact` and `leadForm`. Contact and
    the lead form therefore cannot be toggled separately.
*   `apps/web` renders through a registry keyed by (templateId, sectionType).
    An unknown template or section type renders nothing for that section.
*   The merchant's theme keys (palette, font pair, hero style) are resolved
    against the registries in `packages/shared` at render time; an unknown
    key falls back to the first preset.
*   `apps/web` fetches the schema server-side (3-second timeout),
    revalidates every 60 seconds, and keeps the last known good document
    per slug in memory (bounded: 500 entries, entries older than 24h
    dropped). A 410 `SITE_GONE` response deletes the cached entry —
    "gone" is never served stale, while transient failures (network,
    timeout, 5xx) are. Preview fetches are never cached. Metadata and
    page share one fetch per request.

### 6. Identity, roles and merchant scoping

*   Login is email + password (bcrypt hashes in `gg_users`). On success the
    server signs a JWT (HS256, shared `JWT_SECRET`) with claims `userId`
    (subject), `email`, `role`, `merchantId`, `permissions`, and sets it as
    an httpOnly, sameSite=lax cookie for 7 days. The admin middleware
    redirects unauthenticated `/admin/**` visits to the login page; API
    routes resolve the actor from the cookie on every request.
*   SUPER_ADMIN has `merchantId = null` and must name a merchant explicitly
    in service calls. MERCHANT_ADMIN is pinned to the `merchantId` in their
    token. A `merchantId` sent by the client is used only as the super
    admin's explicit choice; for merchant admins it is ignored for scoping.
*   Enforcement sits in the repository base class (`scopeWhere` /
    `assertInScope`), so a new module gets scoping by extending it rather
    than by remembering to add a filter.
*   The same secret signs preview tokens. Session tokens carry
    `kind: "session"` and preview tokens `kind: "preview"` (shared
    `TOKEN_KIND` constants); session verification rejects any token whose
    kind claim is present and not `"session"`, so a preview token can
    never be used as a session. Preview tokens carry the merchant id and
    the theme overrides and expire in 15 minutes; the schema endpoint
    checks the token's merchant against the requested slug. Preview-token
    issuance is audited.
*   Sessions are **revalidated per request**: the actor is rebuilt from
    the user row, and a missing/inactive user — or a merchant-role user
    whose merchant has been disabled — is rejected. Deactivating a user
    (`PATCH /users/:id/status`, super admin) or disabling a merchant
    therefore takes effect on the very next request, not at token expiry.
*   **Permissions are carried, never checked.** The `permissions` array
    and the `PERMISSIONS` catalogue exist so MERCHANT_STAFF needs no
    schema change later; in the MVP no permission check is performed
    anywhere and admins implicitly hold all permissions. No staff account
    may be created until real checks exist.

### 7. Draft preview and publishing

Decided behaviour: an admin can try a look, see it on the real site in an
iframe, and only then make it live.

Mechanism in the current build:

1.  The admin picks template / palette / font pair / hero style / animations
    on the preview page and requests a preview.
2.  `POST /preview/token` returns a signed token carrying those overrides
    and a URL: `<web>/site/<slug>?preview=<token>`.
3.  `apps/web` passes the token to the schema endpoint, which verifies it
    and composes the schema with the overrides applied and `preview: true`
    in the document. Nothing is written to the database.
4.  The admin applies the same choices on the Site & Theme settings page
    and saves. The save writes the merchant row and is live immediately;
    the audit log records old and new values.

Consequences, stated plainly:

*   Preview covers look-and-feel only. Content edits (services, offers,
    gallery, text) have no draft: they are live as soon as they are saved.
*   "Publish" is not a separate state or action. Saving *is* publishing.
*   The preview token can also render a disabled merchant's site (so an
    admin can work on a site before enabling it); the public schema without
    a token returns 410 `SITE_GONE` for disabled (and nonexistent)
    merchants.

The stored-draft alternative is recorded under Alternatives Considered and
in Q1. It is the largest open design decision in this document.

### 8. Leads and notifications

*   The public lead endpoint validates with zod: name 2–120 chars, phone
    matching an international-ish pattern, optional service id, optional
    ISO datetime, message up to 1000 chars. The merchant is resolved from
    the slug; a submitted service id is kept only if that service belongs
    to the same merchant.
*   Spam control: the endpoint is rate-limited per (IP, slug) — 10
    submissions per 10 minutes, then 429 — and the form carries a hidden
    honeypot field; a filled honeypot returns 201 without writing a lead
    or notifying. The form shows a fixed privacy line: "Your name and
    phone are shared with the parlour so they can respond." Leads can be
    deleted by the merchant admin (own merchant) or the super admin
    (`DELETE /leads/:id`, audited); the retention *period* is decision D8.
*   Lead creation is audited as a public/system event (actor recorded as
    `public`, merchant = the lead's owner, action CREATE).
*   The lead is written first. Notification fan-out runs after the write,
    fire-and-forget from the request's point of view; a notification
    failure never fails the lead submission.
*   A channel is a small interface (`key`, `sendLead(ctx) → SENT | FAILED |
    SKIPPED + detail`). `NotificationService` runs every registered channel
    and writes one `gg_notification_logs` row per channel. Adding WhatsApp
    in phase 1.5 means adding one class and one registration line.
*   The Telegram channel skips, with a logged reason, when the merchant has
    Telegram disabled, has no chat id, or the platform bot token is unset.
    Otherwise it posts the lead summary to the merchant's chat id using the
    single platform bot token from env. The Telegram call has a 5-second
    timeout; each channel's send and log write are isolated (a failed log
    write is retried once, then reported to the console with the lead id).
*   There is no queue (decision D7(a)). A FAILED attempt can be **re-driven**
    manually: Admin → Leads → Notifications → Retry (or
    `POST /notifications/:id/retry`) re-sends that channel for that lead
    and writes a new log row; the original row is kept as history.
*   **Telegram onboarding workflow.** (1) The platform owner creates the
    bot with BotFather and puts its token in `TELEGRAM_BOT_TOKEN`
    (apps/admin env). (2) The merchant opens a chat with the bot and sends
    it any message. (3) The chat id is read from the bot's updates
    (`getUpdates` on the Bot API) — it is the `chat.id` of that message.
    (4) The merchant admin pastes the chat id into Site & Theme → Lead
    alerts and enables Telegram. Until all four steps are done, lead
    alerts log SKIPPED with the specific reason.

### 9. Configuration

*   Env is read in exactly one file per app (`src/lib/env.ts`) and holds
    infrastructure and secrets only. `apps/admin`: `DATABASE_URL` (pooled
    connection used by the running app), `DIRECT_URL` (direct connection
    used for migrations — it bypasses the pooler, which cannot run
    migration DDL; locally the two may be equal), `JWT_SECRET` (production
    boot refuses the built-in development default and any value under 32
    characters), `TELEGRAM_BOT_TOKEN`, `APP_BASE_DOMAIN`, `WEB_APP_URL`.
    `apps/web`: `API_BASE_URL` (server-side schema fetches),
    `NEXT_PUBLIC_API_BASE_URL` (browser-side lead posts),
    `APP_BASE_DOMAIN`. There is no `APP_PORT`: the admin app serves on
    the Next.js default port 3000 and the web app on 3001 (its start
    script passes `-p 3001`). Prisma tooling files (`prisma/seed.ts`,
    `prisma.config.ts`) read env directly — they are tooling, not app
    code, and are exempt from the one-file rule.
*   Business configuration lives in the database: platform settings in
    `gg_platform_settings`, per-merchant settings on the merchant row.
*   Shared constants (palettes, font pairs, hero styles, section
    definitions, templates, roles, permissions, lead statuses, audit
    actions, channel keys) live in `packages/shared`. The admin app
    re-exports them from its own config module; nothing is redefined.
*   Fonts are loaded from a fixed registry of Google Font pairs, mapped to
    CSS variables. A merchant picks a pair by key; no font file or family
    name is ever stored from user input.

### 10. Seed data

`apps/admin/prisma/seed.ts` creates the platform settings, the super admin
(`admin@getgrowly.local`), the demo merchant `glow-grace` with 8 services,
6 gallery items and 2 offers, and its merchant admin
(`demo@getgrowly.local`). Seed passwords are local-development only and are
documented as such. Under `NODE_ENV=production` the seed refuses to create
the known-password accounts unless `SEED_PASSWORD_SUPER_ADMIN` /
`SEED_PASSWORD_DEMO_ADMIN` env values are supplied, in which case those
become the passwords. The seed is idempotent (upserts + create-if-empty).

## Alternatives Considered

### Alternative A: One Next.js app for portal, API and public sites

*   **Pros**: One deployment, no cross-origin calls, no schema contract to
    version.
*   **Cons**: Template code and portal code grow in one tree; restyling or
    adding templates risks the portal; the public site cannot be deployed
    or cached separately.
*   **Reason for Rejection**: Rejected by author: the owner wants the
    customer frontend independent so template work can grow without
    touching the portal, and accepted the cost of a versioned JSON contract
    between the two apps.

### Alternative B: A database (or schema) per merchant

*   **Pros**: Isolation by construction; per-merchant backup is trivial.
*   **Cons**: Migrations and connections multiply with every merchant;
    cross-merchant reporting (all leads, audit) becomes fan-out queries.
*   **Reason for Rejection**: Rejected by author: one database, shared
    schema, `merchant_id` on every merchant-owned table, with scoping
    enforced in the repository layer.

### Alternative C: Stored draft configuration with an explicit Publish step

*   **Pros**: Content and look both get a true draft; "publish" is a real,
    auditable event; matches the decided product language exactly.
*   **Cons**: Every editable entity needs draft state or a draft copy of
    the merchant's site config; the schema composer must read draft or
    published state; more states to test (draft of a disabled merchant,
    publish conflicts, discarding a draft).
*   **Reason for Rejection**: Not rejected on merit — deferred. The MVP
    ships the stateless theme-override preview (§7) and Q1 asks the owner
    whether stored drafts are needed before the first paying merchants, or
    can follow once the basic loop is proven.

### Alternative D: Freeform page builder (drag-and-drop sections, custom CSS)

*   **Pros**: Maximum vendor control.
*   **Cons**: Vendors can produce broken, off-brand pages; support cost per
    merchant rises; rendering contract becomes per-merchant layout data.
*   **Reason for Rejection**: Rejected by author: control is delivered
    through safe presets only (palette, font pair, hero style, section
    toggles and order).

### Alternative E: WhatsApp notifications in the MVP

*   **Pros**: Owners live on WhatsApp; a lead alert there is hard to miss.
*   **Cons**: Needs a Meta WhatsApp Business setup, templates approval, and
    a central number strategy before any customer exists to receive alerts.
*   **Reason for Rejection**: Rejected by author: Telegram only for the
    MVP; WhatsApp becomes phase 1.5 once a real interested customer
    justifies the central-number setup. The channel interface keeps the
    addition local.

## Non-Functional Requirements

*   **Security.** Passwords are bcrypt-hashed. Session and preview tokens
    are HS256 JWTs over one shared secret, separated by a `kind` claim;
    the session cookie is httpOnly. Merchant scoping is enforced
    server-side from the token on every scoped query, and sessions are
    revalidated against the database per request. Login attempts are
    throttled per (email, IP) — 10 failures per 15 minutes, then 429 —
    and failed logins are audited. The public lead endpoint is
    unauthenticated by design; it has zod validation, merchant-active
    checks, a per-(IP, slug) rate limit (10 per 10 minutes) and a
    honeypot field (see Risks for the shared-NAT trade-off). No CAPTCHA
    in the MVP.
*   **Privacy.** A lead contains a visitor's name and phone number. Leads
    are visible only to that merchant's admin and the super admin. Audit
    old/new values can contain merchant contact details; audit reads are
    scoped the same way as leads.
*   **Performance.** Public schema reads are cached at the web app
    (60-second revalidation plus last-known-good fallback). No other
    caching, queueing, or indexing beyond the `merchant_id` indexes is
    specified for MVP traffic levels (tens of merchants, low request
    rates).
*   **Rollout & rollback.** Local and dev-server deployment only. Database
    changes go through Prisma; the handover must state whether migrations
    are committed or `db push` is used, because the two are not
    interchangeable once a second environment exists.
*   **Secrets.** `JWT_SECRET` has a built-in development default in the env
    schema. Production boot refuses that default (and any value under 32
    characters) with an error naming the variable and the fix. The seeded
    account passwords are likewise refused in production unless explicit
    seed-password env values are supplied.

### Risks & Mitigations

| Risk | Effect | Mitigation in this design | Residual risk |
| --- | --- | --- | --- |
| Public lead form spam | Junk leads and junk Telegram alerts train the owner to ignore alerts | Per-(IP, slug) rate limit (10/10 min → 429) + honeypot field (filled honeypot returns 201, writes nothing) + zod validation | Shared-NAT false positives: genuine visitors behind one NAT share a bucket and can be throttled for up to 10 minutes; phone/WhatsApp remain on the page. No CAPTCHA yet. Accepted for the MVP. |
| Fire-and-forget notification in a serverless/short-lived process | Process ends before the Telegram call finishes; lead exists, no log row, no alert | 5s channel timeout, per-channel isolation, log write retried once, manual re-drive of FAILED rows from the admin | The missing-row case is invisible. Acceptable on a long-running dev server; must be revisited before serverless deployment. The transactional outbox (D7(b)) remains the follow-on design. |
| One JWT secret for sessions and preview tokens | A leaked secret forges both admin sessions and previews | `kind` claim is enforced in verification (a preview token is rejected as a session); 15-minute preview expiry; preview issuance is audited | Secret rotation policy is unspecified; separate secrets per purpose are a recorded follow-up under D1(b). |
| Default `JWT_SECRET` in the env schema | A deployment that forgets the secret runs with a public one | Production boot refuses the default and any sub-32-character value, naming the variable and the fix | None for this risk. |
| Known seed passwords reaching a real environment | Anyone who has read the docs can log in as super admin | Seed refuses the known passwords under `NODE_ENV=production` unless explicit seed-password env values are supplied; setup doc makes rotating both seeded passwords step 1 after first login | A local/dev deployment that skips the rotation step still carries them — the setup doc is the control. |
| Login brute force | Password guessing against known emails | Per-(email, IP) throttle: 10 failures per 15 minutes, then 429; failed logins audited | In-memory counter (per instance); a distributed attack across IPs is slowed, not stopped. |
| Trusted-proxy assumption for client IPs | Rate limits and audit IPs read `x-forwarded-for`, which a direct client can spoof | None in code | `x-forwarded-for` is honoured only behind a configured proxy that overwrites it. Dev servers are directly exposed, so IP-based limits are best-effort there — accepted for the demo, gated for commercial use under D1. |
| Audit write is best-effort (failures are logged to console and swallowed) | A mutation can succeed with no audit row | Keeps audit failures from breaking the product; audit rows snapshot `actorEmail` and survive account removal (SetNull) | The audit log is not a proof of completeness — accepted under decision D6(b). If audit ever becomes a compliance claim, writes must become transactional with the mutation (D6(a)). |
| In-memory schema cache in `apps/web` | Cache is per server instance and lost on restart | Last-known-good only needs one prior render; 60 s revalidation bounds staleness | Multi-instance web deployments can serve mixed staleness. Fine for MVP scale. |
| `testimonials` section type has no data source | Dead contract surface; an admin or template author may expect it to work | Documented as reserved-with-no-producer (§5) under decision D5(b) | The type stays in the contract and renders nothing until a testimonials design lands. |
| Permissions array is carried but never checked | A future staff feature may assume checks exist | MVP has no staff accounts; admins implicitly hold all permissions | Must be closed before MERCHANT_STAFF is enabled (phase after MVP). |
| Gallery images are external URLs (Unsplash in the seed) | Dead links break a merchant's site; hotlinking terms are the merchant's problem | None in the MVP | Image upload/hosting is a known follow-up, not designed here. |

--------------------------------------------------------------------------------

## Detailed Implementation Plan

> **Superseded.** This was the pre-review implementation sketch. The
> EGM-resolved plan — `docs/designs/growly-mvp-plan.md` — is the plan of
> record and has been implemented; its Phase 7 check list (E1–E13)
> replaces the Verification Plan below. This section is kept for history.

The remaining work to bring the repo to this specification and hand it
over. Each item names the files it touches; phases are ordered so the repo
stays buildable after each one.

### Phase 1: Close the specification gaps that need no owner decision

#### 1. `apps/admin/src/app/api/v1/audit-logs/route.ts` + `apps/admin/src/server/controllers/index.ts` + new `apps/admin/src/server/services/audit-query.service.ts` (Create/Modify)

*   **Type / Scope**: Backend layering fix.
*   **Proposed Changes**: Move the audit list read behind a service so the
    controller no longer calls a repository directly (AGENTS.md rule 4).

#### 2. `apps/admin/src/lib/env.ts` (Modify)

*   **Type / Scope**: Env validation.
*   **Proposed Changes**: When `NODE_ENV=production`, refuse the built-in
    development `JWT_SECRET` default at startup.

#### 3. `README.md` (Modify) and `docs/DEV_SERVER_SETUP.md` (Create)

*   **Type / Scope**: Handover documentation.
*   **Proposed Changes**: Replace the boilerplate README with the monorepo
    layout, run commands, ports (admin 3000, web 3001), and seeded logins.
    DEV_SERVER_SETUP.md carries the step-by-step: prerequisites, env files
    per app, docker-compose Postgres or local Postgres, Prisma
    generate/migrate-or-push + seed, dev and production run commands, and
    troubleshooting (DB connection, ports, preview token expiry).

### Phase 2: End-to-end verification against local Postgres

#### 4. `docs/E2E_TEST_REPORT.md` (Create)

*   **Type / Scope**: Test evidence document (no code changes in this item).
*   **Proposed Changes**: Record environment, date, and pass/fail with
    evidence for every check in the Verification Plan below. Failures found
    during the run are fixed in the owning module and the check re-run;
    the report records the final state only, plus any accepted residual
    risk.

### Phase 3: Owner-decision items (blocked on Q1, Q4, Q5)

#### 5. Draft depth (Q1)

*   If the owner chooses stored drafts: new design pass over
    `gg_merchants` (draft site-config JSON + published pointer), the schema
    composer, the preview flow, and the settings UI — too large to specify
    here before the decision.
*   If the owner accepts theme-only preview for the MVP: update §7 wording
    in this document from "decided behaviour" to the accepted scope, and
    record the decision in the plan document.

#### 6. Bearer-token API auth (Q4) and testimonials (Q5)

*   Bearer auth, if chosen: `apps/admin/src/lib/auth.ts` accepts an
    `Authorization: Bearer` token in addition to the cookie, verified by
    the same function.
*   Testimonials, if kept: a data source must be designed (merchant-edited
    rows vs. static props). If dropped: remove the type from
    `packages/shared/src/schema.ts` and the web registry, and note the
    contract change (no version bump needed pre-launch since no external
    consumer exists yet).

## Current Implementation Status (annex)

This design is the specification of record. The repo contains an
implementation built alongside the decisions above and hardened by the
EGM-resolved plan (`docs/designs/growly-mvp-plan.md`); this annex records
what the code contains so reviewers can check the design against it. It is
a status note, not part of the specification.

Verified against the code at handover (evidence: `docs/E2E_TEST_REPORT.md`,
checks E1–E13):

*   Monorepo, both apps, and `packages/shared` as §§1–2 specify: layered
    backend (route → controller → service → repository), merchant-scoped
    repositories with single-query scoped writes, a dedicated public
    repository for the unauthenticated surface, `gg_` tables via `@@map`,
    audit written from the service layer, pluggable notification channels
    with Telegram implemented, seed as §10 specifies.
*   The schema contract is typed (§5): discriminated-union section props,
    the version tolerance rule, and 410 `SITE_GONE` tombstone semantics
    are implemented on both sides of the contract.
*   Token safety: `kind`-separated session/preview tokens, production
    refusal of the development JWT secret, production seed-password
    refusal, reserved slugs, login throttling with failed-login audit.
*   Draft/publish is §7 as written: stateless theme-override preview
    token, immediate publish on save. No stored draft exists (decision
    D3; the segmented-draft design is plan Phase 8A, not built).
*   Layering exceptions: **none**. An earlier draft of this annex recorded
    one exception (the audit list controller calling the repository
    directly, plus two further controller→repository call sites found by
    review); all are fixed — controllers reach data only through
    services, verified by grep in E13's companion checks.
*   Migrations: the initial migration and the audit-snapshot migration
    are committed under `apps/admin/prisma/migrations/`; `prisma migrate
    deploy` is the supported path (see `docs/DEV_SERVER_SETUP.md`).

### Verification Plan

*   **Compilation/Build**: `npm run build` at the repo root builds both
    apps; the web build must not fail when the API is unreachable.
*   **Database**: Against a fresh local Postgres: Prisma migrate/push +
    seed complete; `\dt` shows only `gg_`-prefixed application tables.
*   **E2E checks** (each recorded in `docs/E2E_TEST_REPORT.md`):
    1.  Schema API: `GET /api/v1/public/sites/glow-grace/schema` returns
        `schemaVersion: 1`, the demo merchant, and ordered sections.
    2.  Lead flow: `POST` a lead to the public endpoint → row in `gg_leads`
        (status NEW) and one row per channel in `gg_notification_logs`
        (SKIPPED with reason when Telegram is unconfigured).
    3.  Super admin login → JWT session → merchant list returns all
        merchants.
    4.  Merchant admin login → update one of their services → change is
        visible via the API and a `gg_audit_logs` row holds old and new
        values.
    5.  Scope denial: the same merchant admin requesting another merchant's
        service/lead returns 403 or 404 and changes nothing.
    6.  Preview vs publish: issue a preview token with a different palette
        → draft schema shows the new palette and `preview: true`; the
        public schema still shows the old palette; after saving the new
        palette in settings, the public schema shows it.
    7.  Web rendering: `apps/web` serves `/site/glow-grace` with HTTP 200
        and the merchant name in the HTML; a second merchant slug renders
        its own name and theme.
    8.  Disabled merchant: after the super admin disables the demo
        merchant, the public schema returns 404 and the lead endpoint
        returns 404; re-enable restores both.
*   **Static checks**: `npm run lint` in both apps; `grep -rn "process.env"`
    outside the two env helper files returns nothing.

--------------------------------------------------------------------------------

<!-- Provenance: Indicates initial structural drafting via EGM. -->

*Drafted with EGM*
