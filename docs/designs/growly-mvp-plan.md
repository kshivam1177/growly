# Growly MVP — Implementation Plan (EGM-resolved)

*   **Author:** Growly project (owner: Navnit; resolved by the EGM Elephant agent)
*   **Status:** Proposed — owner decisions in §2 are open
*   **Date:** 2026-11-20
*   **Inputs:** Design: `docs/designs/growly-mvp-design.md`. Review: `docs/egm/goldfish-review.md` (10 fresh-context Goldfish reviewers, 5 EGM stages: **15 Blockers, 72 Majors, 34 Nits, 121 findings**).

## 1. How the review was resolved (egm-resolve)

Each finding was classified PROPOSE FIX, CONTEST, ESCALATE, or DECLINE.
Most findings are PROPOSE FIX and are folded into the phases in §3; the
table below records only the classifications that are not plain fixes,
with the evidence a reviewer can check. Finding references use the form
(Stage, lens).

| Finding | Class | Justification |
| --- | --- | --- |
| Remove the four-layer route→controller→service→repository structure; do not add an audit-query service (S5 zoom-out, Major) | CONTEST in part, PROPOSE FIX in part | The layering is the owner's recorded convention (`AGENTS.md` rule 4: route handlers thin → controllers → services → repositories; "No Prisma in controllers"). The plan therefore keeps the layering. The reviewers' narrower point stands: no *new* file is needed — Phase 1 extends the existing `AuditService` with the read method instead of creating `audit-query.service.ts`. |
| Remove MERCHANT_STAFF role, `permissions` array and PERMISSIONS catalogue as inert speculative surface (S5 zoom-out, Major) | CONTEST removal, PROPOSE FIX documentation | The scaffolding is a recorded owner decision: sub-admins are a named later phase and the model was chosen so it "needs no schema change later" (design §3, Non-Goals). Removing it would force a migration in that phase for no MVP gain. The hazard the reviewer names is real, so Phase 6 adds an explicit "permissions are carried, never checked; no staff account may be created until checks exist" note to the design and to `AGENTS.md`-facing docs. |
| Replace `gg_platform_settings` KV store with typed constants (S5 zoom-out, Major) | CONTEST removal, PROPOSE FIX semantics | Business config in the DB is the owner's recorded rule (`AGENTS.md` rule 6). What the reviewers proved is that the four current keys are undefined and unconsumed. Phase 4 defines or removes each key and removes the duplicated defaults (seed becomes the single source, or the defaults constant does — one of them, named in Phase 4). |
| Remove the last-known-good schema cache as premature optimisation (S5 zoom-out, Major) | CONTEST removal, PROPOSE FIX behaviour | CUJ 5 (a merchant site must not blank when the API hiccups) is a stated product goal in the design's Goals/CUJ section, not an optimisation. The cache stays; its proven defects (serves disabled merchants forever, no timeout, unbounded, lost on restart) are fixed in Phase 2. |
| Two-app split is a Blocker; simplify to one app (S8 zoom-out, Blocker #15) | ESCALATE → decision D2 | This contradicts the owner's explicit, recorded decision (two projects, made with Alternative A in front of him; design, Alternatives Considered A). The Elephant does not reverse an owner decision on a reviewer's vote. The plan adopts the review's other branch — make the contract real (Phase 2) — and puts the split itself to the owner as D2 with both branches priced. |
| Public/admin co-location is the wrong boundary (S8 zoom-out, Major) | ESCALATE → noted under D2 | Same owner decision (admin + backend are one project by instruction). The cheap, decision-compatible part — the double schema fetch per page view — is a PROPOSE FIX in Phase 2. |
| Guarantee language vs. best-effort mechanisms: the document contains two MVPs (S8 zoom-out, Major) | ESCALATE → decision D1 | Only the owner can declare whether this specification governs the demo handover or the first paying merchants. Phases below are tagged [demo] or [commercial gate] so either answer stays executable. |
| Cosmetic structural/style Nits: separator-rule consistency, header block rendering, H3 naming schemes (S7 structural/style, Nits) | DECLINE | No reader decision depends on them. Recorded here so they are not re-raised; the Phase 6 documentation pass fixes the ones it touches anyway (anchors, empty table cells, annex placement). |

Everything not listed above and not in §2 is PROPOSE FIX and appears in
§3. Nits from the style lenses are batched into Phase 6 (documentation)
or into the phase that owns the code they describe.

## 2. Decisions required from Navnit (not decided by this plan)

| # | Decision | Options | Blocked work |
| --- | --- | --- | --- |
| D1 | Which MVP does the specification govern? | (a) Demo MVP: handover + dev-server testing; commercial items become a pre-launch gate list. (b) Commercial MVP: Phases 0–5 are all entry criteria before the first paying merchant. | Phase ordering sign-off; CUJ guarantee wording in the design. |
| D2 | Keep the two-app split? | (a) Keep, and make the contract real (Phase 2 as written). (b) Reopen Alternative A (one app) — a new design pass; Phases 2 and parts of 1/7 would be rewritten. | Nothing in Phases 0–1; Phase 2 assumes (a). |
| D3 | Draft depth (design Q1) | (a) Theme-only stateless preview (current build) for the MVP. (b) Segmented draft: stored draft of the merchant-row site config only (theme, hero, animations, sections, profile/about/contact text) with Publish/Discard — specified in Phase 8A. (c) Full draft for catalogue too — returns to design; not specified here (S9 readiness Blocker). | Phase 8A. |
| D4 | Bearer-token API auth (design Q4) | (a) Cookie-only until a real external consumer exists; correct `AGENTS.md` rule 9 wording. (b) Bearer auth as specified in Phase 8B. | Phase 8B. |
| D5 | Testimonials (design Q5) | (a) Remove the type + component (specified in Phase 2, step 2.6 — cheap, pre-launch). (b) Implement later as its own design; keep the type reserved and document it as reserved. | Step 2.6 runs only under (a); under (b) it becomes a one-line doc note. |
| D6 | Audit guarantee | (a) Transactional audit: mutation + audit row in one DB transaction; the Goals wording "a log of every…" stands. (b) Best-effort audit stays; Goals/CUJ wording is downgraded to match, and the gap is a documented accepted risk. | Phase 3, step 3.5. |
| D7 | Notification delivery | (a) Hardened fire-and-forget + manual re-drive of FAILED rows (Phase 3 as written). (b) Transactional outbox + worker with bounded retries (S5 inventive-catalyst) — its own design pass for the worker's runtime. | Phase 3 covers (a); (b) is a follow-on design. |
| D8 | Lead data retention | How long are lead name/phone rows kept, and who may delete them? Plan Phase 5 builds the deletion path and the audit fix regardless; the retention period value is the owner's call. | Phase 5, step 5.3 (period value only). |

Already-answered operational items that are not design decisions:
pricing (design Q2, no code depends on it), the Telegram bot token (Q3 —
needed to E2E the SENT path; the SKIPPED path is testable without it),
the GitHub repository (Q6 — handover mechanics), and buying
`getgrowly.in`.

## 3. The plan

Conventions: every step names the files it touches with Create / Modify /
Delete, the review findings it addresses, and its acceptance checks.
"Build" means `npm run build` at the repo root (both apps) plus
`npm run lint` in the touched app. Phases are ordered so the repo stays
buildable after each phase; run Build after every phase. No phase except
Phase 7 changes test evidence, and Phase 7 changes no product code —
failures found in Phase 7 go back as new steps in the owning phase, and
the affected checks are re-run (S9 readiness, Finding 8/15).

### Phase 0 — Token and credential safety [commercial gate]

Fixes the defects that make the current build unsafe to expose to anyone
outside the owner's machine. No behaviour changes for legitimate users.

*   **0.1 Separate preview tokens from sessions in verification.**
    Modify `apps/admin/src/lib/auth.ts`: add `kind: "session"` at signing
    in `signSession`; make `verifySession` reject any token whose `kind`
    claim is present and not `"session"`. Modify
    `apps/admin/src/server/services/preview.service.ts`: no change needed
    (it already requires `kind: "preview"`); add a shared
    `TOKEN_KIND` constant in `packages/shared/src/constants.ts` (Modify)
    and use it in both places. Replace the literal `900` in
    PreviewController with `APP_CONFIG.previewTokenTtlSeconds`
    (`apps/admin/src/server/controllers/index.ts`, Modify).
    *Addresses:* S7 critic Blocker (preview token as session); S9
    codebase-details Nit (900 literal); S5 inventive-catalyst Major
    (shared secret — partial: kind separation is made real here; separate
    secrets per purpose are recorded as a follow-up under D1(b)).
    *Acceptance:* E2E check E9 (§4) passes: a fresh preview token used as
    the `growly_session` cookie returns 401 from `GET /api/v1/leads` and
    `GET /api/v1/merchant`; the same token still works as `?preview=`;
    normal login still works.
*   **0.2 Refuse the development JWT secret in production.** Modify
    `apps/admin/src/lib/env.ts`: hoist the default into one named constant
    `DEV_DEFAULT_JWT_SECRET` used as the schema default; after parsing,
    if `NODE_ENV === "production"` and the value equals that constant (or
    is under 32 characters), throw an error naming the variable and the
    fix. Modify `apps/admin/.env.example`: warn next to `JWT_SECRET`.
    *Addresses:* S9 readiness Finding 6; S9 codebase-details Major (env
    item 2); design Risks (JWT default).
    *Acceptance:* three boot cases recorded in the E2E report: production
    + default → process exits with the named error; production + custom
    32+ char secret → starts; development + default → starts.
*   **0.3 Seed credentials refuse production.** Modify
    `apps/admin/prisma/seed.ts`: when `NODE_ENV=production`, refuse to
    create the two known-password accounts unless
    `SEED_PASSWORD_SUPER_ADMIN` / `SEED_PASSWORD_DEMO_ADMIN` env values
    are supplied, in which case use them. Local behaviour unchanged.
    *Addresses:* S7 critic Major (seed passwords).
    *Acceptance:* seed run with `NODE_ENV=production` and no seed-password
    env exits non-zero and creates no users; with the env values set, it
    creates the users with those passwords.
*   **0.4 Reserved slugs.** Modify `packages/shared/src/constants.ts`: add
    `RESERVED_SLUGS` (`admin`, `www`, `api`, `app`, `support`, `mail`,
    `getgrowly`, `growly`). Modify
    `apps/admin/src/server/controllers/index.ts` (merchant creation zod
    schema) and `apps/admin/src/server/services/merchant.service.ts`
    (defence in depth): reject a reserved slug with 422.
    *Addresses:* S7 critic Major (reserved slugs).
    *Acceptance:* E2E check E10: creating a merchant with slug `admin`
    returns 422; slug `test-rose` succeeds.
*   **0.5 Login throttling and failed-login audit.** Modify
    `apps/admin/src/server/services/auth.service.ts`: count failed
    attempts per email + IP in memory (15-minute window, max 10);
    on lockout return a distinct error mapped to 429 in
    `apps/admin/src/server/controllers/http.ts` (Modify). Write an audit
    row for failed logins (action LOGIN, `newValues: { email, result:
    "failure" }`, no password material) and for preview-token issuance
    (entityType `PreviewToken`) via `auditService` — issuance hook in
    `apps/admin/src/server/services/preview.service.ts` (Modify).
    *Addresses:* S7 critic Majors (login brute force; audit gaps (2),(3)).
    *Acceptance:* 11 rapid bad logins for one account → the 11th returns
    429; `gg_audit_logs` contains the failure rows and a PreviewToken row
    after one preview issuance.

### Phase 1 — Public path and merchant-scoping integrity [commercial gate]

Removes the fabricated admin from the public surface and makes scoping a
property of the code path.

*   **1.1 Dedicated public read/write path.** Create
    `apps/admin/src/server/repositories/public.repository.ts`: methods
    `findMerchantBySlug(slug)`, `listActiveServices(merchantId)`,
    `listGallery(merchantId)`, `listActiveOffers(merchantId)`,
    `createLead(data)` — every method takes the resolved merchant id and
    puts it in the `where` clause; no actor parameter exists. Modify
    `apps/admin/src/server/services/site-schema.service.ts`,
    `apps/admin/src/server/services/merchant.service.ts`
    (`getPublicSiteBySlug`), and
    `apps/admin/src/server/services/lead.service.ts` to use it; delete
    every synthetic "public" SUPER_ADMIN actor. In the lead service, the
    service-belongs-to-merchant check becomes part of the query
    (`findServiceInMerchant(merchantId, serviceId)`), not a post-read
    comparison.
    *Addresses:* S5 zoom-out Blocker; S5 inventive-catalyst Major; S6
    comprehension Major (public actor vs §6); S7 critic Major (public-read
    pattern); S8 Blocker (isolation as code-path property).
    *Acceptance:* `grep -rn '"public"' apps/admin/src/server` returns no
    actor fabrication; E2E checks E1/E2 pass unchanged.
*   **1.2 Scoped write primitives.** Modify
    `apps/admin/src/server/repositories/base.repository.ts`: add
    `updateScoped(actor, id, data)` / `deleteScoped(actor, id)` patterns
    implemented per repository as a single query with `id` + scope in the
    `where` clause (Prisma `updateMany`/`deleteMany` with count check, or
    `update` with a compound where where the client supports it — the
    implementer uses `updateMany` + count, returning NOT_FOUND on 0).
    Modify `apps/admin/src/server/repositories/index.ts` (Service,
    Gallery, Offer, Lead repositories) and
    `apps/admin/src/server/services/catalogue.service.ts` and
    `lead.service.ts` to use them; services stop calling unscoped
    `update`/`delete` after `findScoped`. Standardise cross-scope id
    access to 404 (a foreign id and a nonexistent id are
    indistinguishable).
    *Addresses:* S7 critic Major (unscoped write primitives) and Nit
    (existence oracle); S6/S9 E2E check-5 ambiguity (status now pinned:
    404 for every cross-scope id access).
    *Acceptance:* E2E check E5 (§4) passes with the pinned expectations.
*   **1.3 All controller→repository call sites behind services.** Modify
    `apps/admin/src/server/services/audit.service.ts`: add
    `list(actor, merchantId?)` on the existing `AuditService`, preserving
    current semantics exactly (super admin: optional merchant filter,
    merchant admin: pinned to own merchant, order `createdAt desc`,
    `take: 200`, include actor email + merchant name). Modify
    `apps/admin/src/server/controllers/index.ts`: `AuditController.list`
    calls the service; `PublicSiteController.getSchema` gets its merchant
    existence/active check from `siteSchemaService` (add a
    `getMerchantState(slug)` method there, Modify
    `site-schema.service.ts`); `PreviewController.issue` gets the merchant
    from `merchantService.getForAdmin`. No route file changes
    (`apps/admin/src/app/api/v1/audit-logs/route.ts` already only
    delegates — S9 codebase-details confirmed no change is needed there).
    *Addresses:* S9 codebase-details Blocker (three call sites, annex
    false) and Major (item 1 specification); S9 readiness Finding 5.
    *Acceptance:* `grep -rn "repositories\." apps/admin/src/server/controllers apps/admin/src/app/api`
    returns nothing; E2E check E11 (audit list, both roles) passes.
*   **1.4 Transactional merchant + admin creation.** Modify
    `apps/admin/src/server/services/merchant.service.ts`
    (`createWithAdmin`): wrap merchant create + admin user create + audit
    write in one Prisma `$transaction` (repositories accept an optional
    transaction client — Modify `apps/admin/src/server/repositories/index.ts`
    to accept `db = prisma` per call). A duplicate admin email now leaves
    no orphan merchant.
    *Addresses:* S7 critic Major (audit gap (5)).
    *Acceptance:* creating a merchant with an already-used admin email
    returns an error and `gg_merchants` has no new row.

### Phase 2 — Make the schema contract real [demo]

The two-app split (D2) is only defensible if the contract is typed,
version-checked, and distinguishes "gone" from "temporarily down".

*   **2.1 Typed per-section props.** Modify
    `packages/shared/src/schema.ts`: replace
    `props: Record<string, unknown>` with a discriminated union —
    `HeroProps`, `OffersProps`, `AboutProps`, `ServicesProps`,
    `GalleryProps`, `ContactProps`, `LeadFormProps` (fields exactly as
    the composer emits today; read
    `apps/admin/src/server/services/site-schema.service.ts` for the field
    lists) — and type `SiteSection` as a union over `type`. Modify the
    composer to build typed sections (including the stored→emitted
    mapping: stored array index → `order`; `id` = `${type}-${order}`;
    `visit` emits `contact` then `leadForm`, both taking the stored
    item's `enabled` as `visible` and consecutive orders). Modify
    `apps/web/src/templates/parlour-classic/sections.tsx` and
    `SiteRenderer.tsx` to consume the union and delete the unchecked
    casts.
    *Addresses:* S6 comprehension Blockers (props undefined; mapping
    unexplained — the mapping is also written into the design, Phase 6);
    S8 Blocker #15 (i).
    *Acceptance:* `grep -rn "as Schema" apps/web/src` and
    `grep -rn "props as" apps/web/src` return nothing; Build passes with
    no new `any` in the touched files; E1 still returns the same section
    sequence for `glow-grace`.
*   **2.2 Version gate in apps/web.** Modify
    `apps/web/src/lib/schema.ts`: after fetching, if
    `doc.schemaVersion` is greater than the `SCHEMA_VERSION` the web app
    was built with, treat the fetch as failed (fall back to last known
    good; if none, render the unavailable page). Modify
    `packages/shared/src/schema.ts`: export `SCHEMA_VERSION` comment
    stating the tolerance rule (older web tolerates newer *section
    types*; it does not tolerate a higher `schemaVersion`).
    *Addresses:* S7 critic Major (version tolerance unsupported); S8
    Blocker #15 (ii).
    *Acceptance:* with the API stubbed to return `schemaVersion: 99`,
    `/site/glow-grace` renders last-known-good or the unavailable page,
    never a blind render; normal E7 rendering unaffected.
*   **2.3 Tombstone semantics + cache discipline.** Modify
    `apps/admin/src/server/controllers/index.ts`
    (`PublicSiteController.getSchema`): a merchant that exists but is
    disabled, or does not exist, returns **410** with body
    `{ error: "Site unavailable", code: "SITE_GONE" }` on the public
    (non-preview) path; preview-token access to a disabled merchant keeps
    working. Modify `apps/web/src/lib/schema.ts`: on 410, delete the
    cached entry and return null (unavailable page); on network error,
    timeout, or 5xx, return last known good; add a 3-second
    `AbortSignal.timeout` to the fetch; bound the cache (max 500 entries,
    evict oldest; entries older than 24h are dropped on read). Modify
    `apps/web/src/app/site/[slug]/page.tsx`: call `fetchSiteSchema` once
    and share the result between metadata and page (dedupe the double
    fetch).
    *Addresses:* S7 critic Blockers/Majors (deactivation negated; CUJ 5
    narrowness); S8 Blocker (tombstone vs transient); S5 zoom-out Major
    and S5 inventive-catalyst Nit (cache) as PROPOSE FIX per §1; S8 Major
    (double fetch).
    *Acceptance:* E2E check E8 (§4) passes in its rewritten form: render →
    disable → within one revalidation window the site serves the
    unavailable page and the lead endpoint 404s → re-enable → site back.
    With the API stopped after a successful render, the site still serves
    stale content (CUJ 5) in the same web process.
*   **2.4 Schema fetch resilience on the API side.** No code change;
    covered by 2.3's timeout. (Recorded so the S7 critic CUJ 5 finding is
    not left half-mapped.)
*   **2.5 Gallery image host rule.** Modify
    `packages/shared/src/constants.ts`: export
    `ALLOWED_IMAGE_HOSTS = ["images.unsplash.com"]` (mirrors
    `apps/web/next.config.ts`). Modify
    `apps/admin/src/server/services/catalogue.service.ts` and
    `merchant.service.ts`: reject gallery/logo/hero URLs whose host is
    not in the list, with a 422 naming the allowed hosts.
    *Addresses:* S7 critic Nit (gallery URL vs renderer allow-list).
    *Acceptance:* creating a gallery item with an `example.com` image URL
    returns 422; an Unsplash URL succeeds.
*   **2.6 Testimonials removal (only under D5(a)).** Modify
    `packages/shared/src/schema.ts` (remove the type), Modify
    `apps/web/src/templates/parlour-classic/registry.ts` (remove the
    entry/import), Modify
    `apps/web/src/templates/parlour-classic/sections.tsx` (delete
    `TestimonialsSection`). Under D5(b), skip this step; Phase 6 documents
    the type as reserved-with-no-producer.
    *Addresses:* S5 zoom-out Major; S9 readiness Finding 14; S9
    codebase-details Major (item 6 file list completed here).

### Phase 3 — Side-effect reliability [demo: steps 3.1–3.4; commercial gate: 3.5 under D6/D7]

*   **3.1 Telegram call timeout.** Modify
    `apps/admin/src/server/services/notifications/telegram.channel.ts`:
    add `AbortSignal.timeout(5000)` to the fetch.
    *Addresses:* S7 critic Major (notification failure mode 1).
*   **3.2 Per-channel isolation.** Modify
    `apps/admin/src/server/services/notifications/notification.service.ts`:
    wrap each channel's send **and** its log write in its own try/catch;
    a failed log write is retried once, then reported to console with the
    lead id (the lead row remains the durable record).
    *Addresses:* S7 critic Major (failure mode 2).
*   **3.3 Re-drive for failed notifications.** Modify
    `apps/admin/src/server/services/notifications/notification.service.ts`:
    add `retryLog(logId, actor)` — re-sends that channel for that lead
    (scoped: merchant admin only for own merchant) and writes a new log
    row. Create route
    `apps/admin/src/app/api/v1/notifications/[id]/retry/route.ts` +
    controller entry (Modify controllers index). Add a "Notifications"
    list + Retry button to the admin leads area (Modify
    `apps/admin/src/app/admin/leads/page.tsx`).
    *Addresses:* S7 critic Major (failure mode 3) and S8 Major (no
    reconciliation) at the (a) level of D7; S5 inventive-catalyst Major
    (outbox) is the (b) branch of D7, not built here.
    *Acceptance (3.1–3.3):* with Telegram enabled and an unreachable
    api.telegram.org (hosts entry), a lead still returns 201 within ~5s,
    a FAILED log row exists, other channels are unaffected, and Retry
    after removing the block writes a second row.
*   **3.4 Audit coverage completion.** Modify
    `apps/admin/src/server/services/lead.service.ts`: audit lead creation
    (actor recorded as `public`, merchant = owner, action CREATE).
    Modify `platform-settings.service.ts`: record old values on writes.
    (Failed-login and preview-issuance audit landed in 0.5.)
    *Addresses:* S7 critic Major (audit gaps (1),(4)).
*   **3.5 Transactional audit (only under D6(a)).** Modify repositories to
    accept a transaction client (done for merchant creation in 1.4;
    extend to catalogue, lead status, merchant update) and services to
    run mutation + `auditService.log` inside one `$transaction`;
    `AuditService.log` stops swallowing errors when called inside a
    transaction. Under D6(b), skip; Phase 6 downgrades the Goals wording.
    *Addresses:* S5 inventive-catalyst Major (audit atomicity).

### Phase 4 — Validation, pagination, session lifecycle [commercial gate]

*   **4.1 Zod schemas for every write endpoint.** Modify
    `apps/admin/src/server/controllers/index.ts`: add schemas for
    merchant update (fields = the existing allow-list, with types),
    service/gallery/offer create+update, lead status (enum from
    `LEAD_STATUSES`), preview issue. Modify
    `apps/admin/src/server/services/merchant.service.ts` and
    `preview.service.ts`: validate `templateId`, `themePalette`,
    `fontPair`, `heroStyle` against the `packages/shared` registries and
    the `sections` payload against `SECTION_DEFINITIONS` shape before
    persisting or signing; invalid → 422. Remove `String(...)`/
    `Number(...)` coercion in `catalogue.service.ts` (Modify) — the zod
    layer owns types.
    *Addresses:* S7 critic Major (validation claim false; presets
    unenforced server-side).
    *Acceptance:* E2E check E12: `PUT /merchant` with
    `themePalette: "not-a-palette"` → 422 and no change; service create
    with `price: "abc"` → 422 (not 500); lead PATCH with a bogus status
    → 422.
*   **4.2 Pagination.** Modify repositories (leads, audit, merchants in
    `apps/admin/src/server/repositories/index.ts`): accept
    `page`/`pageSize` (default 50, max 200) and return
    `{ items, total, page, pageSize }`. Modify controllers to parse the
    params and the admin list pages (`leads`, `audit`, `merchants`) to
    page. Update design §4 in Phase 6.
    *Addresses:* S7 critic Major (silent truncation).
    *Acceptance:* seed 60 leads for the fixture merchant (script in
    Phase 7) → `GET /leads?page=2&pageSize=50` returns 10 items and
    `total: 60`.
*   **4.3 Session revalidation + credential lifecycle.** Modify
    `apps/admin/src/lib/auth.ts` (`getActor`): after verifying the token,
    load the user row (one indexed query); reject when the user is
    missing/inactive, or when a merchant-role user's merchant is
    disabled. Create `apps/admin/src/app/api/v1/auth/change-password/route.ts`
    (current + new password, bcrypt) and
    `apps/admin/src/app/api/v1/users/[id]/status/route.ts` (super admin
    deactivates a user; audited). Add both to design §4 in Phase 6.
    *Addresses:* S7 critic Major (irrevocable sessions; no credential
    endpoints).
    *Acceptance:* deactivate the demo admin as super admin → the demo
    admin's existing cookie gets 401 on the next API call; change-password
    works and the old password stops working.
*   **4.4 Platform settings semantics.** Modify
    `apps/admin/prisma/seed.ts` and the defaults in
    `platform-settings.service.ts`: keep exactly one source of defaults
    (the service constant; the seed calls the service path or the seed is
    documented as the source — implementer removes the duplicate, keeping
    the seed as source). Remove `maintenanceMode` from the defaults
    (enforced nowhere); keep `platformName`, `supportEmail`,
    `defaultLeadNotificationChannels` with defined meanings written into
    the design in Phase 6 (default channels = the channel keys a new
    merchant starts with; today only `telegram` exists). Correct design
    §4: platform-settings reads are super-admin only (matches
    `PlatformSettingsService.list`).
    *Addresses:* S5 zoom-out Major (KV store) as resolved in §1; S6
    comprehension Major (settings semantics); S7 critic Nit (§4 auth
    column; dead maintenanceMode); S9 codebase-details (duplicated
    defaults).

### Phase 5 — Abuse control and PII lifecycle [commercial gate]

*   **5.1 Lead endpoint rate limit + honeypot.** Modify
    `apps/web/src/templates/parlour-classic/LeadForm.tsx`: add a hidden
    `company` field. Modify
    `apps/admin/src/server/services/lead.service.ts` (or middleware in
    the public route): in-memory token bucket per (IP, slug) — 10
    submissions / 10 minutes → 429; a filled honeypot returns 201 without
    writing a lead or notifying. Document the shared-NAT false-positive
    trade-off in the design Risks (Phase 6).
    *Addresses:* S5 inventive-catalyst Major (lead spam); design Risks
    (spam row).
    *Acceptance:* 11 rapid submissions → 11th is 429; a honeypot
    submission returns 201 and creates no row in `gg_leads`.
*   **5.2 Audit trail survives account removal.** Modify
    `apps/admin/prisma/schema.prisma`: `AuditLog.actor` relation
    `onDelete: SetNull`, `actorUserId` becomes nullable, add
    `actorEmail String? @map("actor_email")` snapshot written by
    `AuditService` (Modify `audit.service.ts`). Migration step per
    Phase 6's migration decision (6.1 runs first in execution order —
    see §5 note).
    *Addresses:* S7 critic Major (audit erasable; PII lifecycle).
*   **5.3 Lead deletion + privacy notice.** Create route
    `apps/admin/src/app/api/v1/leads/[id]/route.ts` DELETE handler
    (merchant admin own merchant, super admin any; audited DELETE).
    Modify `apps/web/src/templates/parlour-classic/LeadForm.tsx`: render
    a fixed privacy line under the form ("Your name and phone are shared
    with the parlour so they can respond."). The retention *period* is
    D8; the deletion path ships regardless.
    *Addresses:* S7 critic Major (no deletion path; no form notice).

### Phase 6 — Documentation and design correction [demo]

*   **6.1 Migration decision, executed.** Create
    `apps/admin/prisma/migrations/` by generating the initial migration
    from the current schema; from this point the single supported path is
    `prisma migrate deploy` (deploy) / `prisma migrate dev` (change).
    `db push` is documented as local-scratch only. Rollback per phase:
    code changes revert by git; a bad migration is rolled back by
    restoring the pre-migration database backup taken in the setup doc's
    step, or by a hand-written reverse migration — the setup doc states
    which, with commands. (Execution order: this step runs **before**
    Phase 5.2's schema change; it is listed here because it is a
    documentation/handover item, and §5 records the dependency.)
    *Addresses:* S9 readiness Blocker (migrate-vs-push; rollback); S6
    comprehension Nit (setup path unstated).
*   **6.2 Design document amendments.** Modify
    `docs/designs/growly-mvp-design.md`: (i) §5 gains the per-section
    props catalogue (from 2.1) and the stored→emitted mapping table;
    (ii) §4 gains request payloads for every write endpoint and states
    that super admins select a merchant with `?merchantId=` on **all**
    scoped endpoints; (iii) §9 enumerates both apps' env vars by name,
    including why `DIRECT_URL` exists (migrations/pooler bypass) and
    apps/web's `API_BASE_URL`, `NEXT_PUBLIC_API_BASE_URL`,
    `APP_BASE_DOMAIN`; (iv) §8 gains the Telegram onboarding workflow
    (owner creates the bot via BotFather → token to env; merchant starts
    a chat with the bot → chat id read from the bot's updates → merchant
    admin enters chat id + enables Telegram in Settings); (v) annex
    corrections: three layering exceptions (fixed in 1.3), the "closely"
    claim replaced by the verified list, env rule stated with its Prisma
    tooling exemption (`prisma/seed.ts`, `prisma.config.ts` are tooling,
    not app code — the Verification grep in 7.3 is scoped to match);
    (vi) §4 platform-settings auth corrected (4.4); (vii) CUJ 2 wording
    fixed for the one-template reality ("template choice" removed from
    Goals until a second template exists); (viii) Risks updated: seed
    credentials row, login throttling row, trusted-proxy note
    (`x-forwarded-for` honoured only behind a configured proxy — dev
    servers are directly exposed, recorded as accepted for the demo,
    gated for commercial under D1); (ix) structural fixes: annex moved
    after the Detailed Implementation Plan, Risks folded under
    Non-Functional Requirements as a subsection, heading anchors added,
    empty data-model table cells filled; (x) guarantee wording aligned
    with D1/D6 outcomes.
    *Addresses:* S6 comprehension Majors/Nits not otherwise mapped; S7
    structural Majors/Nits; S7 style Blocker/Majors/Nits (batch); S9
    style Majors/Nits about the plan/design wording (batch); S7 critic
    Nits (CORS wording in §4; token-in-URL exposure noted in §7).
*   **6.3 README + dev-server setup.** Modify `README.md`: monorepo
    layout, both apps, ports (admin 3000 via Next default — stated as
    such; web 3001 via `-p 3001` in its dev script), root commands
    (`npm run dev:admin`, `npm run dev:web`, `npm run build`,
    `npm run db:migrate`, `npm run db:seed`). Create
    `docs/DEV_SERVER_SETUP.md` with numbered steps and an expected result
    per step: prerequisites (Node 20+, Postgres 16 or the repo's
    `docker-compose.yml` — cite it as existing, postgres:16-alpine, db
    `growly`, port 5432); env files by exact path (`apps/admin/.env`,
    `apps/web/.env.local`) with every variable from 6.2(iii); migrate +
    seed commands from 6.1; **step 1 after first login: rotate both
    seeded passwords** (values copied from `apps/admin/prisma/seed.ts`,
    named as the single source); run commands for dev and production;
    troubleshooting entries (DB connection refused → is Postgres/docker
    up; port in use → which process; preview shows published site →
    token expired after 15 minutes, re-issue; Telegram SKIPPED → check
    the three skip reasons in order). Note the overlap with
    `docs/SUPABASE_SETUP.md`: local Postgres is the supported MVP path;
    Supabase is an optional later move via `DATABASE_URL`/`DIRECT_URL`.
    Note `APP_PORT` is currently unused by any script — either wire it
    or drop it from the env schema in this step (Modify
    `apps/admin/src/lib/env.ts` if dropped).
    *Addresses:* S9 readiness Findings 7, 16; S9 codebase-details Major
    (item 3, incl. APP_PORT); S9 style Major ("step-by-step" claim made
    true).

### Phase 7 — End-to-end verification [demo]

Runs after Phases 0–6. Changes no product code.

*   **7.1 Fixture.** Create `scripts/e2e/fixture.sh` (Create): logs in as
    super admin (cookie jar file), creates merchant slug `test-rose`,
    name "Rose Test Salon", palette `sage`, with admin
    `rose@getgrowly.local`, via `POST /api/v1/merchants`; prints the
    merchant id. Teardown `scripts/e2e/teardown.sh` (Create): deletes the
    fixture merchant and its rows by SQL cascade and restores
    `glow-grace` to its seeded palette (`rosewood`) and active state.
    *Addresses:* S9 readiness Blocker (no second merchant); S9
    codebase-details Major (item 4 fixtures).
*   **7.2 Evidence standard.** `docs/E2E_TEST_REPORT.md` (Create) records
    per check: the exact command/request, the expected result, the
    actual result, pass/fail, and — in an appendix — every first-run
    failure, the phase step that fixed it, and the re-run result. A
    residual risk is recorded only with the check it belongs to, the
    risk, and the name of the person who accepted it.
    *Addresses:* S9 readiness Finding 8; S9 style Majors (report wording).
*   **7.3 The checks.** §4 of this plan is the check list; it replaces
    the design's Verification Plan checks.
*   **7.4 Re-verification rule.** Any product-code change after Phase 7
    re-runs the checks that touch the changed area and amends the
    report's appendix. Handover states which owner decisions (D1–D8)
    were still open at handover time.
    *Addresses:* S9 readiness Finding 15 (phase ordering).

### Phase 8 — Decision-gated work (blocked on §2)

*   **8A Segmented draft (only under D3(b)).** Modify
    `apps/admin/prisma/schema.prisma`: add
    `draftSiteConfig Json? @map("draft_site_config")` and
    `hasUnpublishedDraft Boolean @default(false)` to Merchant. The draft
    JSON shape is typed in `packages/shared/src/schema.ts` (Create
    `SiteConfigDraft` = template/palette/fontPair/heroStyle/animations/
    sections + profile text fields). Modify
    `merchant.service.ts`: `saveDraft`, `publishDraft` (copies draft →
    live columns, audits PUBLISH as STATUS_CHANGE with old/new),
    `discardDraft`. Modify `site-schema.service.ts`: preview composes
    from the draft when a preview token is presented (token no longer
    needs to carry overrides; it carries only merchant id + kind).
    Modify `apps/admin/src/app/admin/settings/page.tsx`: Save draft /
    Publish / Discard buttons and an "unpublished draft" banner; Modify
    `apps/admin/src/app/admin/preview/page.tsx`: preview reads the
    stored draft (the pickers write the draft). Edge cases decided here:
    a draft on a disabled merchant is allowed and publishable; saving
    live settings while a draft exists overwrites nothing — publish
    always wins last, and the UI warns when a draft is older than the
    last live save (compare `updatedAt`). Catalogue (services, gallery,
    offers) stays immediate-publish, stated in the UI copy.
    *Addresses:* S9 readiness Blocker (stored-draft branch unspecified —
    now specified); S5 inventive-catalyst Major (segmentation); S8 Major
    (false binary — the middle option now exists with a price).
*   **8B Bearer auth (only under D4(b)).** Modify
    `apps/admin/src/server/services/auth.service.ts` + controllers:
    login also returns the token in the response body. Modify
    `apps/admin/src/lib/auth.ts` (`getActor`): accept
    `Authorization: Bearer <token>`; when both header and cookie are
    present, the header wins for `/api/v1/**` calls; verification is the
    same `verifySession` (which, after 0.1, rejects preview tokens).
    Portal pages keep cookie-only auth (`middleware.ts` unchanged).
    *Acceptance:* valid bearer → 200 on `GET /api/v1/leads`; preview
    token as bearer → 401; cookie path unchanged.
    *Addresses:* S9 readiness Blocker (bearer item unspecified); S9
    codebase-details Major (item 6 file list completed here).

## 4. E2E check list (replaces the design's Verification Plan)

Environment: fresh local Postgres (docker-compose), `prisma migrate
deploy` + seed, both apps running (admin `http://localhost:3000`, web
`http://localhost:3001`). Fixture from step 7.1 where a check names
`test-rose`. Every check records command, expected, actual.

| # | Check | Expected |
| --- | --- | --- |
| E1 | `GET /api/v1/public/sites/glow-grace/schema` | 200; `schemaVersion: 1`; merchant name "Glow & Grace Beauty Parlour"; section types in order: hero, offers, about, services, gallery, contact, leadForm. |
| E2 | `POST /api/v1/public/sites/glow-grace/leads` with `{name:"Test User", phone:"+919999999999", serviceId:<first seeded service id>, preferredDateTime:"2026-11-21T10:00:00.000Z", message:"E2E"}` | 201 with a lead id; row in `gg_leads` (status NEW); exactly **1** row in `gg_notification_logs` (one registered channel) with status SKIPPED and detail containing "disabled" (seed has Telegram disabled); poll up to 10s for the log row (fan-out is async). |
| E3 | Login as super admin (`POST /api/v1/auth/login`, cookie jar) → `GET /api/v1/merchants` | 200; list contains `glow-grace` and (after fixture) `test-rose` — total 2. |
| E4 | Login as demo merchant admin → `PUT /api/v1/services/<id>` changing "Signature Glow Facial" price 1499 → 1599 → `GET /api/v1/audit-logs` | 200s; audit row with entityType Service, action UPDATE, `old_values.price = 1499`, `new_values.price = 1599`. Restore the price afterwards. |
| E5 | As demo admin: `PUT /api/v1/services/<a test-rose service id>`; `PATCH /api/v1/leads/<a test-rose lead id>`; `GET /api/v1/services?merchantId=<test-rose id>` | Every cross-scope call returns **404** (pinned in 1.2); before/after `SELECT` on the target rows shows no change; the `?merchantId=` of another merchant is ignored for merchant admins (list returns own rows only). |
| E6 | `POST /api/v1/preview/token` with palette `sage` → fetch the preview schema; fetch the public schema; then `PUT /api/v1/merchant` with `themePalette: "sage"` → fetch public schema again; restore `rosewood` | Preview doc: palette `sage`, `preview: true`. Public doc before save: `rosewood`. After save: `sage`. |
| E7 | `GET http://localhost:3001/site/glow-grace` and `/site/test-rose` | Both 200; each HTML contains its own merchant name and its palette's `--primary` value from `packages/shared` (rosewood `#77253d`, sage `#3f6148`). |
| E8 | Render `glow-grace` once → `PATCH /api/v1/merchants/<id>/status {isActive:false}` → wait one revalidation window (≤60s) → fetch site + schema + lead POST → re-enable | Site serves the unavailable page; schema returns 410 `SITE_GONE`; lead POST 404; after re-enable all return to normal. Separately: stop the admin app after a successful render → site still serves stale content (same web process). |
| E9 | Preview token as session cookie (Phase 0.1) | 401 on admin endpoints; token still valid as `?preview=`. |
| E10 | Reserved slug + fixture creation (Phases 0.4, 7.1) | `admin` → 422; `test-rose` → 201. |
| E11 | `GET /api/v1/audit-logs` as super admin and as demo admin | Super admin sees platform rows; demo admin sees only `glow-grace` rows. |
| E12 | Validation probes (Phase 4.1) | Bogus palette, bogus lead status, non-numeric price → 422 each, no 500s, no rows changed. |
| E13 | Static checks | `npm run build` passes; `npm run lint` passes in both apps; `grep -rn "process.env" apps/admin/src apps/web/src --include=*.ts --include=*.tsx \| grep -v "src/lib/env.ts" \| grep -v "src/generated"` returns nothing (Prisma tooling files outside `src/` are exempt per 6.2(v)). |

## 5. Execution order and dependencies

Phases run 0 → 1 → 2 → 3 → 4 → 6 → 7 for the handover, with two
exceptions: step 6.1 (migrations) must land before step 5.2 (schema
change), so in practice Phase 5 runs after 6.1; and Phase 8 items run
only when their §2 decision is made, each followed by a Phase 7
re-run of the affected checks (step 7.4). [commercial gate] phases
(0, 1, 4, 5, and 3.5 under D6/D7) are required before the first paying
merchant only if D1 is answered (b); under D1(a) they remain scheduled
as the pre-launch gate and the handover proceeds after Phases 2, 3
(demo steps), 6, 7.

## 6. Handover gate

Handover is complete when: Build passes; E1–E13 are recorded in
`docs/E2E_TEST_REPORT.md` with the evidence standard of step 7.2;
`docs/DEV_SERVER_SETUP.md` exists as specified in 6.3; and the report
names which of D1–D8 were still open. The Telegram SENT path (Q3) is
verified only if the owner has supplied a bot token and a test chat id;
otherwise the report records the SKIPPED path as verified and the SENT
path as unverified, in those words.

--------------------------------------------------------------------------------

*Resolved with EGM (egm-resolve). Review findings: `docs/egm/goldfish-review.md`.*
