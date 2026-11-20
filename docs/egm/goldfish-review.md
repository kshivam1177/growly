# Goldfish Review — Growly MVP Design

**Target:** `docs/designs/growly-mvp-design.md` (616 lines; FeatureRange 1–515, DetailedRange 516–616)
**Method:** EGM Goldfish Review Protocol (`egm-review`, consolidated/uninterrupted flow). Every reviewer ran in a fresh context with no build history. GoldfishContext for all stages except Stage 6: the design document plus `AGENTS.md` (repo root) and read access to the repo. Stage 6 (Comprehension) read the document alone, per the protocol.
**Date:** 2026-11-20

## Reviewer Status

| Stage | Reviewer lens | Status |
| --- | --- | --- |
| 5 — Initial Zoom Out | egm-zoom-out (Skeptical Architect) | completed |
| 5 — Initial Zoom Out | egm-inventive-catalyst | completed |
| 6 — Comprehension Test | egm-comprehension | completed |
| 7 — Critic Review | egm-design (Design Critic, security/multi-tenancy brief) | completed |
| 7 — Critic Review | egm-structural | completed |
| 7 — Critic Review | egm-style | completed |
| 8 — Intermediate Zoom Out | egm-zoom-out | completed |
| 9 — Implementation Readiness | egm-implementation-readiness | completed |
| 9 — Implementation Readiness | egm-codebase-details | completed |
| 9 — Implementation Readiness | egm-style | completed |

Findings below are reproduced **verbatim** from each reviewer, grouped by stage and lens, in the order received. Severity counts and cross-stage synthesis are in the final section.

--------------------------------------------------------------------------------

## Stage 5 — Initial Zoom Out

### Lens: egm-zoom-out (Skeptical Architect)

Context sufficiency check (reviewer's preamble): passed. The Overview, Problem, Goals, and Non-Goals state what is being built and why a fresh reader can follow the root problem — a parlour needs a managed page that turns visits into enquiries, with vendor control limited to safe presets. The findings below are therefore simplicity, YAGNI, reuse, and dead-end findings, not a context failure.

#### Blocker

- Severity: Blocker
- Affected Scope: Technical Plan §2 "Layering inside apps/admin" (public synthetic actor); §6; verified in `apps/admin/src/server/services/site-schema.service.ts` and `lead.service.ts`
- Simplicity Rationale: Reuse is achieved by fabricating a `"public"` actor with the `SUPER_ADMIN` role so unauthenticated public reads can pass through merchant-scoped repositories. This defeats the document's own root security invariant — scope comes from a verified session, never invented — and is a known anti-pattern (bypassing standard authentication by privilege escalation). Any future repository method that trusts that actor inherits god-mode access from a public path. The simpler, safer structure is a small number of explicitly slug-scoped public read methods (`findBySlug` + content by that resolved `merchantId`), with no actor at all. Do not build further public features on the synthetic-actor pattern.

#### Major

- Severity: Major
- Affected Scope: Overview; Technical Plan §1; §5; Alternatives Considered — Alternative A
- Simplicity Rationale: Two deployable Next.js apps, a shared package, a versioned JSON contract, cross-origin calls, CORS scoping, subdomain rewriting, schema-version tolerance for unknown section types, and a tokenised cross-app preview are all paid for in the MVP, which has exactly one template, one trade, and a stated scale of tens of merchants. The only justification given for rejecting the one-app alternative is a preference for future template independence — a speculative, post-MVP requirement that is itself listed under Non-Goals ("Templates beyond `parlour-classic`"). This is the largest single complexity decision in the document and it is asserted, not evidenced. At minimum the design should state what near-term event makes paying the contract cost now cheaper than extracting `apps/web` when a second template actually arrives.

- Severity: Major
- Affected Scope: Technical Plan §7 "Draft preview and publishing"; Open Questions Q1; CUJ 2
- Simplicity Rationale: A signed-token, iframe, cross-app preview mechanism has been built that does not deliver the stated root behaviour. CUJ 2 shows the cost plainly: the admin picks a palette/font in Site Preview, views it, then goes to a different page and applies the *same choices again* and saves. Preview is theme-only, content has no draft, and "Publish" does not exist — yet the full token machinery (issuance endpoint, `kind` claim, 15-minute expiry, slug-matching, uncached preview fetches, disabled-merchant exception) is already in place. This is complexity spent on the shell of a publish workflow while Q1 — the actual product decision — remains open. Simpler MVP options (preview rendered directly from the settings page's unsaved state, or save-and-revert for theme keys) were not considered; only the heavyweight stored-draft alternative is recorded.

- Severity: Major
- Affected Scope: Technical Plan §5; CUJ 5; Non-Functional Requirements — Performance; verified in `apps/web/src/lib/schema.ts`
- Simplicity Rationale: Premature optimisation. A bespoke in-memory last-known-good cache (a per-instance `Map` in `apps/web`) is layered on top of Next.js 60-second revalidation, for a workload the document itself describes as tens of merchants at low request rates, with no measured bottleneck and no uptime requirement that makes CUJ 5 ("backend outage does not blank live sites") an MVP need. The admitted costs — per-instance mixed staleness, loss on restart, a never-cache exception for previews — are complexity bought to survive an outage scenario that has not been shown to matter before the first paying customer. Platform revalidation alone is the simpler default; add the fallback cache when an outage actually harms a live merchant.

- Severity: Major
- Affected Scope: Non-Goals (sub-admins); Technical Plan §3 (`gg_users.permissions`), §6; verified in `packages/shared/src/constants.ts`
- Simplicity Rationale: YAGNI carried in three places at once: a `MERCHANT_STAFF` role, a `permissions` array on every user, and a seven-entry `PERMISSIONS` catalogue in the shared contract (`content:edit`, `services:manage`, `leads:reply`, …) — none of which is ever checked in the MVP. The document's own Risks table concedes the hazard: a future staff feature may assume checks exist. Speculative permission vocabularies are almost never the right shape when the real feature is designed, so this is not free forward-compatibility; it is dead contract surface plus a false sense of safety. A single later migration adding the column is cheaper than carrying and documenting an inert authorisation model. The same applies to the reserved WhatsApp entry in `NOTIFICATION_CHANNELS` for a phase-1.5 channel with no implementation.

- Severity: Major
- Affected Scope: Open Questions Q5; Technical Plan §5 (section types); Risks table; verified in `packages/shared/src/schema.ts` and `apps/web/src/templates/parlour-classic/registry.ts`
- Simplicity Rationale: `testimonials` is not merely a reserved type name: the shared contract defines it and the web template registers a working `TestimonialsSection` component, while the backend schema composer never emits the section and no testimonials data model exists anywhere. That is a fully built renderer for a feature with no producer — dead surface in two apps that invites an admin or template author to expect it to work. Q5 frames "keep the type reserved" as a low-cost option; the code search shows the cost has already been spent. Remove the type and the component from the MVP contract, or design the data source; do not keep a half-feature as a placeholder.

- Severity: Major
- Affected Scope: Technical Plan §3 (`gg_platform_settings`), §4 (platform-settings endpoints), §9 "Configuration"; verified in `apps/admin/src/server/services/platform-settings.service.ts` and `prisma/seed.ts`
- Simplicity Rationale: A generic key-value platform-settings platform — table, repository, service, API endpoints, admin page, audit entries on writes — exists for four keys (`platformName`, `supportEmail`, `defaultLeadNotificationChannels`, `maintenanceMode`) whose defaults are duplicated verbatim in both the seed and `PLATFORM_SETTING_DEFAULTS`, and which no code path was found to consume in order to change behaviour (the Telegram token and channel behaviour do not read them; maintenance mode gates nothing). An untyped KV store is the most speculative form of configuration: it anticipates settings that have not been named, at the price of losing type safety and duplicating defaults. Until a specific setting demonstrably needs runtime editing by the super admin, typed constants in `packages/shared` are simpler and sufficient.

- Severity: Major
- Affected Scope: Technical Plan §2; Detailed Implementation Plan, Phase 1 item 1
- Simplicity Rationale: The four-hop data flow (route → controller → service → repository) is applied uniformly to what is mostly pass-through CRUD — code search confirms the repositories are largely one-line Prisma delegates and services/gallery/offers share one catalogue service — and the plan's first implementation item is to create a new `audit-query.service.ts` solely so a read-only audit list stops calling a repository directly. That is adding a file and an indirection to satisfy the layering diagram, not to hold any business rule. Minimal data flow (Zoom-Out Standard §2) asks the opposite question: for list reads with no business logic, either let the existing `AuditService` own the query or record a deliberate, narrow exception. Extending ceremony by default is how a small codebase acquires enterprise weight before it has enterprise problems.

#### Nit

- Severity: Nit
- Affected Scope: Technical Plan §8 "Leads and notifications"; verified in `apps/admin/src/server/services/notifications/`
- Simplicity Rationale: A channel interface, a fan-out service, and a per-channel log table are built for exactly one registered channel (`[new TelegramChannel()]`), justified by a phase-1.5 WhatsApp addition that has no customer yet. The abstraction itself is small and the seam is plausible, so this is a Nit rather than a Major — but the document should be honest that the interface's shape (single `sendLead`, synchronous result, no retry/queue) is a guess about the second channel's needs, and the fire-and-forget delivery it wraps is already flagged as lossy in Risks. If WhatsApp's API does not fit this shape, the "one class and one registration line" claim will not hold.

- Severity: Nit
- Affected Scope: Technical Plan §§4, 6, 8; Detailed Implementation Plan (whole section)
- Simplicity Rationale: Altitude drop. A high-level design that still carries three undecided architectural questions (Q1 draft depth, Q4 bearer auth, Q5 testimonials) simultaneously specifies file-by-file creation lists, JWT claim names, a 7-day cookie, a 15-minute token, validation lengths (name 2–120 chars, message ≤1000), a `take: 200` list cap, and a full error-code-to-status table. These are implementation-plan details; embedding them in the specification of record means every trivial change becomes a design amendment, and it inverts the document's priorities — pages of settled minutiae beside paragraphs of unresolved architecture. The Detailed Implementation Plan should reference the code and the open decisions, not restate constants the code already owns. Separately, Q4 leaves a direct contradiction unresolved for a fresh reader: `AGENTS.md` rule 9 states the API is JWT-secured and externally usable, while the design ships cookie-only auth and defers the question — one of the two documents should be corrected now, even if the correction is "cookie-only until a consumer exists."

**Lens count: Blocker 1, Major 7, Nit 2 — 10 findings.**

### Lens: egm-inventive-catalyst

- Severity: Major
- Affected Scope: §8 Leads and notifications; Risks & Mitigations — fire-and-forget notification, missing notification-log row
- False Compromise: Lead durability is traded against notification reliability as if both cannot be guaranteed together. Notification fan-out runs fire-and-forget after the lead write, with no retry or queue; a `FAILED` row is treated as the mitigation, and if the process ends before the Telegram call completes there may be no log row at all. Error handling is therefore passive recording — or, in the process-death case, invisibility — rather than active delivery mitigation.
- Proposed Resolution: Intermediary + Beforehand Cushioning + Blessing in Disguise (catalogue #8, #4, #7) — transactional outbox: write one pending notification row per channel in the same database transaction as the lead, then have a worker drain the outbox with bounded retries and exponential backoff, keyed idempotently by lead + channel. Exhausted retries move to an explicit dead-letter/`FAILED` state that is queryable and re-drivable, converting a failure signal into a re-routing action instead of a terminal log entry.
- Secondary Liabilities: A worker/queue process to run and monitor, duplicate-delivery risk requiring idempotency, retry/DLQ triage overhead, and possible delayed rather than immediate alerts.

- Severity: Major
- Affected Scope: Risks & Mitigations — audit write; §2 Layering inside apps/admin; Goals — audit log
- False Compromise: Audit completeness is traded against mutation availability as if the only choices are "audit failure breaks the product" or "audit failure is logged to console and swallowed." That dichotomy is false for this architecture: the mutation and the audit row live in the same Postgres database, so atomicity does not require a distributed system. As designed, a create/update/delete/status change can succeed with no audit row, and the audit log is explicitly not proof of completeness.
- Proposed Resolution: Intermediary (catalogue #8), in its transactional-outbox/atomic form — perform the business mutation and its audit entry in a single Prisma/database transaction through the service layer, so either both commit or neither does. No separate infrastructure is needed while audit and business data share one database.
- Secondary Liabilities: Longer transactions and possible contention on hot rows, transaction plumbing that must be carried consistently through the service/repository layers, and business mutations now rolling back when an audit write genuinely cannot be persisted.

- Severity: Major
- Affected Scope: §2 Layering inside apps/admin — public site endpoints and scoped repositories
- False Compromise: Code reuse is traded against least-privilege isolation. To avoid a second read path, public unauthenticated reads are run through a synthetic "public" actor carrying the super admin role plus a server-resolved merchant id. This couples the most exposed surface in the system to the most privileged role in the system: any future scoped-repository bug, new module that trusts the actor's role, or scope-assertion omission inherits cross-merchant reach from a public endpoint, defeating the CUJ 4 guarantee by construction rather than by explicit public-read rules.
- Proposed Resolution: Extraction / Taking Out (catalogue #2) — extract a dedicated, least-privilege public read repository/projection that accepts only the merchant id resolved from the slug, exposes only the fields needed to compose the published site schema, and has no super-admin claims and no write or cross-merchant list capability. Keep the merchant-admin scoped repository for authenticated traffic only.
- Secondary Liabilities: A second read path to maintain and test, some duplicated query/composition logic, and a risk of behaviour drift between public and admin reads that must be covered by contract tests on the schema.

- Severity: Major
- Affected Scope: §7 Draft preview and publishing; Alternatives Considered — Alternative C; Open Questions Q1
- False Compromise: Preview-before-publish is surrendered for content and weakened for look-and-feel by framing the alternative as maximal: either the current stateless theme-token preview where saving *is* publishing, or draft state for "every editable entity." That overstates the cost. The product's core selling point — restyling inside safe presets — concerns the merchant's site configuration (template, palette, font pair, hero style, animations, section order/visibility), which is already concentrated on the merchant row, not distributed state machines for every service, offer and gallery row.
- Proposed Resolution: Segmentation (catalogue #1) — segment the draft problem: add a draft site-config JSON blob plus a published pointer on `gg_merchants` only (the shape already sketched in Phase 3, item 5), so look-and-feel and section composition get a true draft → preview → publish/discard flow by pointer flip, while content CRUD may remain immediate-publish for the MVP by explicit scope, not by architectural necessity.
- Secondary Liabilities: Two config versions to validate, migrate and test, publish/discard UI and audit events to build, and a concurrent-edit conflict case (settings saved while a draft exists) that needs a defined rule.

- Severity: Major
- Affected Scope: §6 Identity, roles and merchant scoping; Risks & Mitigations — one JWT secret; Non-Functional Requirements — Secrets
- False Compromise: Operational simplicity of one `JWT_SECRET` is accepted against blast radius, with only the `kind` claim and the 15-minute preview expiry as mitigation. The `kind` claim does not reduce the compromise: whoever obtains the shared secret can mint either token type, including a 7-day super-admin session, and rotating the secret to contain a preview-token leak necessarily invalidates all admin sessions. Token-type separation is presented as mitigation when it provides none against the stated threat.
- Proposed Resolution: Segmentation (catalogue #1) — segment signing material by token purpose: separate secrets for session tokens and preview tokens, or per-purpose keys derived from a master secret with the purpose as KDF context, verified only by the corresponding verifier. Each purpose then rotates and is revoked independently.
- Secondary Liabilities: Additional secrets to provision, store and rotate, more env/startup validation, and a rotation runbook that must state which token population each rotation invalidates.

- Severity: Major
- Affected Scope: Non-Functional Requirements — Security; Risks & Mitigations — public lead form spam; §8 Leads and notifications
- False Compromise: An unauthenticated, notification-triggering public endpoint is launched with validation as its only check, as if abuse control necessarily means CAPTCHA friction for legitimate visitors. The accepted cost is not abstract: junk leads generate junk Telegram alerts, which the document itself notes will train merchants to ignore real alerts — degrading the MVP's core lead-alert function. No active backpressure is specified before public launch.
- Proposed Resolution: Dynamics + Intermediary (catalogue #6, #8) — put an adaptive rate-limiting intermediary in front of `POST /public/sites/:slug/leads`: per-IP and per-slug token buckets with a `429` backpressure response, plus a silent honeypot field, escalating to a CAPTCHA challenge only when a bucket is exceeded. Normal visitors see no added friction; abusive volume is throttled before it reaches the database or Telegram.
- Secondary Liabilities: A limiter store or edge configuration to operate, false positives for visitors behind shared carrier-grade NAT, tuning per-slug thresholds, and monitoring to distinguish attacks from a merchant's genuine marketing spike.

- Severity: Nit
- Affected Scope: §5 The site schema contract; CUJ 5 — backend outage does not blank live sites; Risks & Mitigations — in-memory schema cache
- False Compromise: CUJ 5's availability guarantee rests on a last-known-good cache that is per-process memory in `apps/web`, so the guarantee silently fails in the common correlated case: a web-app restart or deploy during a backend outage loses every cached schema and blanks sites the cache was meant to protect. Availability is traded against the simplicity of in-process caching even though the cached document is public, non-sensitive data that is safe to hold in a shared store.
- Proposed Resolution: Beforehand Cushioning + Intermediary (catalogue #4, #8) — keep the in-process cache as the first tier, but back it with a shared stale-while-revalidate cache (shared store or CDN cache keyed by slug and `schemaVersion`) that survives a single web instance's restart and is populated on every successful schema fetch.
- Secondary Liabilities: Extra cache infrastructure and invalidation logic, bounded cross-instance staleness to reason about, and another component whose outage must itself fall back gracefully to the in-process copy.

**Lens count: 6 Major, 1 Nit — 7 findings.**

--------------------------------------------------------------------------------

## Stage 6 — Comprehension Test

### Lens: egm-comprehension (document alone, no codebase)

**What this proposes**
Growly is a multi-tenant managed website service whose MVP serves only beauty parlours: a super admin onboards a parlour, the parlour's merchant admin edits services, gallery, offers and contact details and restyles the site only through safe presets (palette, font pair, hero style, section toggles/order, animations), and visitors submit a lead form. Leads are stored in Postgres, shown to the merchant in the same admin portal, and notified out through pluggable channels, with Telegram the only channel built for the MVP. The proposal also includes an audit log of mutations and logins, a seeded demo parlour (`glow-grace`) for pitching, preview-before-publish for look-and-feel, and handover as locally/dev-server runnable code with an E2E report and setup document, explicitly excluding payments, booking calendars, sub-admin logins, email/WhatsApp notifications, extra templates/trades, and production deployment.

**How the existing system works, per this document**
Per the document there is no separate legacy system described; the "current build" is presented as an implementation that already exists alongside the specification in a monorepo of `apps/admin` (portal plus all backend/API, Prisma and Postgres), `apps/web` (a stateless frontend that renders a JSON site schema fetched from the backend), and `packages/shared` (the shared contract). The annex says that build already follows the layered backend, `gg_`-prefixed shared-schema tables, merchant scoping from the session token, Telegram notification channel, and seed data described in the plan. Its known divergences are that preview is a stateless theme-override token with immediate publish on save rather than a stored draft, the README is still boilerplate with no setup/E2E documents, schema changes are applied by generate/push with no committed migrations, and one audit-log controller bypasses the service layer.

#### Blocker

- Severity: Blocker
- Affected Scope: §5 The site schema contract — section `props`
- Discrepancy Description & Rationale: The example schema shows `"props": { }` empty, and no section type is given a props definition anywhere in the document — a fresh reader cannot say what data a `hero`, `services`, `gallery`, `contact` or `leadForm` section actually carries (service rows, image URLs, timings, merchant fields, form configuration). Since this JSON document is stated to be the *only* contract between backend and frontend, the core of that contract cannot be paraphrased from the document.

- Severity: Blocker
- Affected Scope: §3 Data model (`gg_merchants` section settings) to §5 schema composition
- Discrepancy Description & Rationale: Stored sections are described only as `[{key, enabled}]` in display order, while emitted schema sections have `id` (e.g. `hero-0`), `type`, `visible`, `order` and `props`. The document does not explain how the stored array becomes the emitted array: where `order` and the suffixed `id` come from, where each type's content is sourced from (merchant row vs. `gg_services`/`gg_gallery_items`/`gg_offers`), or how defaults are supplied for a newly created merchant beyond CUJ 1's assertion that "default sections" exist. The `visit` key splitting into both `contact` and `leadForm` is stated, but its stored enabled/order value mapping to two emitted sections is not.

#### Major

- Severity: Major
- Affected Scope: §4 API surface and §6 Identity, roles and merchant scoping — super admin access to scoped endpoints
- Discrepancy Description & Rationale: §6 says a super admin "must name a merchant explicitly in service calls" and §4 documents that naming only for `GET /merchant` (`?merchantId=`). For the scoped CRUD endpoints (`/services`, `/gallery`, `/offers`, `/leads`, `/audit-logs`) the document never says how a super admin selects the merchant — query parameter, header, path, or not at all — even though §4 says a super admin without a merchant sees all leads (max 200), which contradicts a blanket explicit-merchant requirement. A fresh implementer cannot reproduce the super admin workflow for another merchant's content.

- Severity: Major
- Affected Scope: §2 Layering inside `apps/admin` — "synthetic public actor" vs. §6 scoping rules
- Discrepancy Description & Rationale: §2 says public endpoints use a synthetic actor "with the super admin role plus an explicit merchant id resolved server-side from the slug" to reuse scoped repositories. §6 says a super admin's client-supplied merchant id is an explicit *choice*, and scoping for merchant admins comes from the token. The document does not explain which rule governs this synthetic actor, what token/session it carries (public requests have no auth per §4), or why this construction cannot be reached by an unauthenticated caller for a different slug. The two sections do not connect into one coherent scoping model for public reads.

- Severity: Major
- Affected Scope: §8 Leads and notifications; Open Question Q3; CUJ 3
- Discrepancy Description & Rationale: The Telegram flow assumes prerequisites that are never described as a workflow: how a merchant obtains a Telegram chat id, how that chat id and the merchant's Telegram enabled flag get entered and by whom, how the merchant starts a conversation with the single platform bot so it may message them, and how the owner obtains the bot token via BotFather beyond naming BotFather in Q3. A fresh reader can paraphrase the send/skip logic but not the setup that makes a real merchant reachable.

- Severity: Major
- Affected Scope: §3 `gg_platform_settings` and §4 `GET/POST /platform-settings`
- Discrepancy Description & Rationale: Platform settings are exemplified only as "name, support email, default channels, maintenance flag", with no definition of what the maintenance flag does (to the portal, public sites, or lead submission), what "default channels" means when only Telegram exists and merchants have their own Telegram settings, or what `POST` to this endpoint does (create, upsert, or update individual keys). The settings are invoked as the home for business configuration in §9, but their semantics cannot be paraphrased.

- Severity: Major
- Affected Scope: §4 API surface — request payloads and the `PUT /merchant` allow-list
- Discrepancy Description & Rationale: The API table gives methods, paths, auth and one-line purposes, but almost no request bodies. `PUT /merchant` is restricted to "allow-listed fields only" without listing them; `POST /merchants` is described in CUJ 1 as taking name, slug, city, phone plus admin email/password, but §4 does not confirm that payload; service/gallery/offer create-update fields are left to be inferred from §3's loose table descriptions. A fresh reader cannot write a client against this API surface from the document alone.

- Severity: Major
- Affected Scope: Goals (template choice), §5/§7 preview flow, and CUJ 2
- Discrepancy Description & Rationale: Goals and §7 step 1 present "template choice" / picking a template as a merchant control, while Goals and Non-Goals state the MVP has exactly one template, `parlour-classic`, so there is nothing to choose between; the document never reconciles this. CUJ 2 also requires the admin to pick palette/font in Site Preview, then repeat "the same choices" manually under Site & Theme and save, without explaining why the preview page cannot apply the previewed choices — the two-step duplication reads as a disconnect between the preview mechanism (§7) and the stated "preview before publish" product behaviour.

- Severity: Major
- Affected Scope: §9 Configuration — environment variables
- Discrepancy Description & Rationale: §9 lists `DATABASE_URL` and `DIRECT_URL` with no explanation of why two database URLs exist or when each is used, and lists the remaining variables only descriptively ("base domain, web app URL, port") without their names, unlike the named secrets. It also says env is read in "exactly one file per app" while the Verification Plan checks for `process.env` outside "the two env helper files", without naming the web app's helper or stating what env `apps/web` needs at all (e.g. how it locates the admin API). Setup from this section alone is not reproducible, which matters because a setup document is a stated Goal.

#### Nit

- Severity: Nit
- Affected Scope: Header/Status, Provenance footer, and Detailed Implementation Plan Phase 1 item 1
- Discrepancy Description & Rationale: Project-process terms are used without definition: "EGM", "EGM Elephant agent", "EGM Goldfish review" and "Drafted with EGM" are never expanded or explained in the document, and Phase 1 item 1 justifies a change by citing "AGENTS.md rule 4" without stating the rule. A fresh reader cannot tell what process produced the document or what rule the layering fix enforces.

- Severity: Nit
- Affected Scope: §5 theme registries; Goals preset counts
- Discrepancy Description & Rationale: The document promises 5 palette presets, 3 font pairs and 3 hero styles, and says unknown keys fall back to "the first preset", but enumerates only the single examples `rosewood`, `classic-serif` and `editorial` from the sample schema. The full preset keys and what each hero style or animation toggle actually changes visually are not in the document, so "first preset" and the merchant's actual choices cannot be identified from the document alone.

- Severity: Nit
- Affected Scope: Detailed Implementation Plan Phase 1 item 3 and Verification Plan — database setup
- Discrepancy Description & Rationale: The plan alternates between "Prisma generate/migrate-or-push", "migrate/push" and (in Non-Functional Requirements) a warning that migrations and `db push` "are not interchangeable", without ever stating which one the handover will use; Phase 1 item 3 also lists "docker-compose Postgres or local Postgres" as setup content without saying whether a docker-compose file exists in the repo or is to be created in that item. A fresh reader cannot state the intended database setup path.

**Lens count: 2 Blockers, 7 Majors, 3 Nits — 12 total.**

--------------------------------------------------------------------------------

## Stage 7 — Critic Review

### Lens: egm-design (Design Critic — security & multi-tenancy brief)

#### Blocker

- **Severity:** Blocker
- **Affected Scope:** Design §6 and Risks table ("`kind` claim separates token types"); `apps/admin/src/lib/auth.ts` (`verifySession`), `apps/admin/src/server/services/preview.service.ts`, `apps/admin/src/server/repositories/index.ts` (`LeadRepository.list`)
- **Finding & Recommendation:** The claimed token-type separation is one-way only. `PreviewService.verifyToken` checks `kind: "preview"`, but `verifySession` never checks `kind` at all — it accepts any HS256 token with a `sub`. A preview token carries `sub` = the issuing admin's userId and `merchantId`, so anyone holding a preview URL (a bearer link, valid 15 minutes, routinely shared/embedded for the iframe) can copy the token into the `growly_session` cookie and be accepted by `getActor`/middleware as that admin, scoped to that merchant. `role` is `undefined` (not SUPER_ADMIN), so `scopeWhere` pins them to the token's merchant — which is enough to call `GET /api/v1/leads` and read that merchant's lead names and phone numbers, plus catalogue/settings reads. The Risks table lists the `kind` claim as the mitigation for the shared secret; that mitigation does not exist in the dangerous direction. Recommendation: reject any token with a `kind` claim (or `kind !== "session"`) in `verifySession`, add an explicit `kind: "session"` claim at signing, and add a regression test: preview token presented as session cookie → 401 on every admin endpoint, including `/leads`.

- **Severity:** Blocker
- **Affected Scope:** Design §3 ("disabling a merchant … also takes its public site and lead form down") and §5/CUJ 5; `apps/web/src/lib/schema.ts` (`fetchSiteSchema`)
- **Finding & Recommendation:** Deactivation is negated by the availability fallback. `fetchSiteSchema` returns `lastKnown.get(slug)` for *any* non-OK response, including the deliberate 404 the API returns for a disabled merchant. A disabled merchant's site therefore keeps serving indefinitely (until the web process restarts), with its lead form rendered, even though §3 presents `is_active = false` as the platform's only suspension/takedown mechanism — e.g. for non-payment, abuse, or a compromised merchant. CUJ 5 (serve stale on outage) and §3 (disable takes the site down) are in direct conflict and the design never distinguishes them. Recommendation: the schema endpoint must return a distinguishable tombstone for disabled/nonexistent merchants (e.g. 410 or a typed error body), and `apps/web` must evict `lastKnown` and render the unavailable page on that signal, falling back to stale only on 5xx/network failure. Add an E2E case: render site → disable merchant → site is down within the revalidation window.

#### Major

- **Severity:** Major
- **Affected Scope:** Design §6, §4 API surface; `apps/admin/src/lib/auth.ts` (`getActor`, `signSession`), `apps/admin/src/server/services/auth.service.ts`
- **Finding & Recommendation:** Sessions are irrevocable and never revalidated. `getActor` trusts the JWT alone for its full 7-day life and never touches the database, so deactivating a user, changing their role or merchant, disabling their merchant, or a password compromise has no effect on already-issued tokens; logout only clears the browser cookie and does not invalidate a copied token. Compounding this, the API surface in §4 contains no password-change, password-reset, or user-deactivation endpoint at all — there is no in-product way to rotate a merchant admin's credential. The design is silent on all of this. Recommendation: state the revocation model explicitly; at minimum check `user.isActive` (and merchant `isActive` for merchant roles) when resolving the actor, shorten TTL or add a token-version/`passwordChangedAt` claim bumped on credential changes, and add change-password and super-admin user-deactivation to the §4 API surface before MVP handover.

- **Severity:** Major
- **Affected Scope:** Design §4 (`POST /auth/login`), NFR Security, Risks table; `apps/admin/src/server/services/auth.service.ts`, `apps/admin/src/server/controllers/index.ts` (`AuthController.login`)
- **Finding & Recommendation:** The login endpoint is the only credential check in the system and has no brute-force defence: no rate limit, no lockout/backoff, no CAPTCHA, and failed attempts are not audited (only successful logins write a LOGIN entry). The Risks table addresses spam on the public lead form but never mentions credential stuffing against `/auth/login`, despite bcrypt comparison being the sole barrier for every merchant's data and the super-admin account. Recommendation: add per-account + per-IP throttling/lockout to the design and the risk table, audit failed logins (without logging passwords), and specify alerting or at least log visibility for repeated failures.

- **Severity:** Major
- **Affected Scope:** Design §2 ("synthetic 'public' actor with the super admin role"); `apps/admin/src/server/services/site-schema.service.ts`, `lead.service.ts`, `apps/admin/src/server/repositories/base.repository.ts` and `index.ts`
- **Finding & Recommendation:** The public-read pattern defeats the scoping architecture it claims to reuse. `assertInScope` is a no-op for SUPER_ADMIN, and the public paths deliberately fabricate a SUPER_ADMIN actor, so repository scoping provides zero protection there; isolation rests entirely on each caller remembering a manual check — in `LeadService.createFromPublicSite` the load-bearing line is `found.merchantId === merchant.id` *after* an unscoped cross-merchant read. The same fragility exists for writes: repository `update`/`delete` primitives are unscoped and are only safe because each service happens to call `findScoped` first; nothing in the base class enforces that pairing, contrary to §2's claim that a new module "gets scoping by extending it." Alternatives Considered also never evaluates defence-in-depth (e.g. Postgres row-level security) against app-layer-only enforcement. Recommendation: give public reads a dedicated repository path that requires an explicit merchant id in the `where` clause (no fake SUPER_ADMIN), make scoped update/delete the only write primitives (id + scope in one query), and document why RLS was or was not adopted.

- **Severity:** Major
- **Affected Scope:** Design Goals ("audit log of every create, update, delete, status change and login"), §3, Risks table; `apps/admin/src/server/services/audit.service.ts`, `lead.service.ts`, `platform-settings.service.ts`, `merchant.service.ts`
- **Finding & Recommendation:** Audit completeness is weaker than the headline goal, beyond the acknowledged best-effort write. Counterexamples in the current build the design does not disclose: (1) public lead creation — a CREATE of the system's most sensitive PII record — writes no audit entry; (2) failed logins and logouts are unaudited; (3) preview-token issuance, a security-relevant action that renders even a disabled merchant's site, is unaudited; (4) platform-setting writes record only new values, no old values; (5) merchant + first-admin creation is not transactional (no `$transaction` anywhere in the codebase), so a duplicate admin email leaves an orphaned merchant with no admin and a misleading audit trail. Recommendation: enumerate in the design exactly which events are audited and which are not, wrap merchant+admin creation (and ideally mutation+audit) in a transaction, record old values for platform settings, and audit lead creation (actor = public, merchant = owner) and preview issuance.

- **Severity:** Major
- **Affected Scope:** Design §8, CUJ 3, Risks table; `apps/admin/src/server/services/lead.service.ts`, `notifications/notification.service.ts`, `notifications/telegram.channel.ts`
- **Finding & Recommendation:** CUJ 3's guarantee — "one notification log row per registered channel exists" — is not met even on a long-running server, and the Risks table only covers the serverless process-death case. Three unmitigated failure modes: (1) the Telegram `fetch` has no timeout/AbortSignal, so a hanging Telegram API leaks a pending promise per lead indefinitely; (2) in `NotificationService.notifyNewLead`, if writing one channel's log row throws, the loop aborts and later channels are never attempted, and the outer fire-and-forget `.catch` only console-logs — the missing-row case the design calls "invisible" can occur without any process death; (3) there is no retry, queue, or dead-letter, so a transient Telegram 429/5xx permanently loses the alert that is the product's core value. No alternative (transactional outbox, background queue, scheduled re-send of FAILED rows) is evaluated. Recommendation: add a fetch timeout, isolate per-channel send+log in its own try/catch so one channel cannot starve another, and either adopt an outbox/retry design or explicitly downgrade CUJ 3's wording and record the accepted loss window.

- **Severity:** Major
- **Affected Scope:** Design CUJ 5, §5; `apps/web/src/lib/schema.ts`
- **Finding & Recommendation:** CUJ 5 ("backend outage does not blank live sites") holds only in the narrowest case. The last-known-good store is a per-process in-memory `Map`: it is empty after any `apps/web` restart or redeploy (precisely when an operator may restart things during an outage), differs across instances, and never evicts entries, so it grows unboundedly with merchant count and retains stale documents forever. Further, the fallback triggers on fetch *failure*; a hanging-but-not-dead API (no timeout is set on the schema fetch) stalls the page render instead of serving stale content. Recommendation: qualify CUJ 5 in the design (same process, previously rendered, API failing fast), add a fetch timeout so the fallback is reachable, bound the cache (size/TTL), and state the multi-instance expectation for the dev-server deployment the handover targets.

- **Severity:** Major
- **Affected Scope:** Design §2 ("Controllers parse and validate input (zod)"), Goals (safe-preset control), §9; `apps/admin/src/server/controllers/index.ts` (`MerchantController.update`, catalogue factory, `LeadController.setStatus`, `PreviewController.issue`), `merchant.service.ts`
- **Finding & Recommendation:** The validation claim is false for most of the write surface, and the safe-preset guarantee is unenforced server-side. Only login, merchant creation, and lead creation use zod. Merchant update passes the raw body through an allow-list with no type or registry validation: `themePalette`, `fontPair`, `templateId`, `heroStyle`, and the entire `sections` JSON can be arbitrary strings/structures, so the "no freeform input anywhere" goal depends on the admin UI behaving. Catalogue create/update coerce with `String(...)`/`Number(...)` (a non-numeric price becomes `NaN` and a 500), lead status is cast directly from the body (invalid status → Prisma error → 500 instead of 422), and preview overrides are signed into a token unvalidated. Recommendation: correct §2 or close the gap — zod schemas per endpoint in controllers, and validate every preset key against the `packages/shared` registries in the service layer before persistence or token signing.

- **Severity:** Major
- **Affected Scope:** Whole document vs. feature-spec standard (Alternatives Rule; Risks & Limits); Design §4/Q4, Alternatives Considered A–E, Goals, NFR Performance
- **Finding & Recommendation:** Standard-compliance gaps on the decisions this review was asked to stress-test. Alternatives A–E cover app split, DB-per-merchant, drafts, page builder, and WhatsApp — but there is no alternatives evaluation for (a) the auth model (cookie-only vs. bearer token is left as open question Q4 rather than a decided trade-off), (b) tenancy enforcement (application-layer scoping vs. RLS/schema isolation beyond Alternative B's DB-level framing), or (c) notification delivery (fire-and-forget vs. queue/outbox). The Goals are also entirely qualitative: no success metrics, no measurable acceptance criteria, and NFR Performance offers only "tens of merchants, low request rates" with no request-rate, latency, or cost figures against which the no-queue/no-cache design can be judged. Recommendation: add alternatives subsections with concrete rejection rationale for auth, tenancy enforcement, and notification delivery; resolve or explicitly defer Q4 with a decision date; and add numeric MVP targets (merchants, leads/day, schema-read latency) to the NFR section.

- **Severity:** Major
- **Affected Scope:** Design §4 (`GET /leads` "max 200"), §3; `apps/admin/src/server/repositories/index.ts` (`LeadRepository.list`, `AuditRepository.list`)
- **Finding & Recommendation:** Silent truncation with no pagination anywhere. Leads are capped at `take: 200` and audit logs at `take: 200` (the audit cap is not mentioned in the design at all), with no offset/cursor, no total count, and no UI path to older records. For the system's two most important datasets this means data becomes unreachable in the portal simply by succeeding: a busy parlour's older leads, and any audit history beyond the newest 200 rows platform-wide-filtered per merchant, effectively disappear — undermining both the lead-management goal and the audit feature's purpose. Recommendation: specify pagination (cursor or page/size + total) for leads, audit logs, and merchants in §4, or explicitly scope the 200-row window as an MVP limit with a documented follow-up.

- **Severity:** Major
- **Affected Scope:** Design §10, Risks table, Goals (dev-server handover); `apps/admin/prisma/seed.ts`, `apps/admin/src/lib/env.ts`
- **Finding & Recommendation:** The risk treatment of shipped credentials is incomplete. The Risks table covers the default `JWT_SECRET`, but the seed commits working, human-readable passwords for the super admin (`admin@getgrowly.local`) and the demo merchant admin (`demo@getgrowly.local`) directly in `seed.ts`. §10 calls them "local-development only," yet the stated delivery goal is that the owner will run this seed on his own dev server — a machine that may be network-reachable — with no forced rotation, no production-mode refusal (the design itself notes the equivalent JWT check "is not specified in code today"), and no checklist item tying the two defaults together. A default handover deployment is fully compromisable by anyone who has read the public repo history. Recommendation: add seed credentials to the Risks table alongside the JWT default, require the seed to refuse (or randomise and print once) known passwords when `NODE_ENV=production`, and put credential rotation as step one of the dev-server setup document.

- **Severity:** Major
- **Affected Scope:** Design §1 (subdomain addressing), §4 (`POST /merchants`); `apps/admin/src/server/controllers/index.ts` (slug regex), `apps/web/src/middleware.ts`
- **Finding & Recommendation:** No reserved-slug policy. Merchant creation accepts any slug matching `^[a-z0-9-]+$`, including `admin` — the hostname the architecture reserves for the admin portal (`admin.<base-domain>`) — plus `api`, `support`, `app`, etc. A merchant slugged `admin` is either unreachable (its subdomain routes to the portal deployment) or, depending on DNS, shadows/confuses a platform host; the web middleware special-cases only `www`. Slug is also the public, permanent address of a merchant's business, so collisions discovered later cannot be fixed without breaking their URL. Recommendation: define a reserved-slug list in `packages/shared`, reject it at merchant creation, and note the platform hostnames (`admin`, `www`) as permanently reserved in §1.

- **Severity:** Major
- **Affected Scope:** Design NFR Privacy, §3 (cascade deletes); `apps/admin/prisma/schema.prisma` (`AuditLog`, `Lead`, relations)
- **Finding & Recommendation:** No data-lifecycle design for PII or for the audit trail itself. Lead name/phone PII has no retention period, no deletion path (there is no lead-delete endpoint), and no consent/privacy-notice requirement for the public form that also forwards the PII to Telegram, a third party. Meanwhile the audit log — presented as a headline trust feature — is structurally erasable: `AuditLog.actor` is `onDelete: Cascade` from `User`, so deleting a user destroys their entire audit history, and merchant deletion cascades leads and notification logs. Audit immutability/retention is never specified. Recommendation: add a Privacy/lifecycle subsection covering lead retention and deletion, the form's privacy notice, Telegram as a PII processor, and change the audit actor relation to `SetNull`/restrict (with a snapshotted actor email) so the trail survives account removal; state explicitly that audit rows are append-only.

#### Nit

- **Severity:** Nit
- **Affected Scope:** Design §4 (`GET/POST /platform-settings` — "session (writes: super admin)"); `apps/admin/src/server/services/platform-settings.service.ts`
- **Finding & Recommendation:** Documentation/code mismatch plus dead configuration: the table implies any session can read platform settings, but `PlatformSettingsService.list` also throws FORBIDDEN for non-super-admins. Separately, the seeded `maintenanceMode` platform setting is defined in the defaults and §3's table but is enforced nowhere in either app — a setting an operator can flip with no effect. Recommendation: correct the §4 auth column, and either wire `maintenanceMode` to behaviour or remove it from the MVP defaults and note it as reserved.

- **Severity:** Nit
- **Affected Scope:** Design CUJ 4, §4 error mapping; `apps/admin/src/server/repositories/base.repository.ts` (`assertInScope`), `controllers/http.ts` (`mapError`)
- **Finding & Recommendation:** Cross-merchant existence oracle. `assertInScope` throws FORBIDDEN (403) when another merchant's row exists, while a nonexistent id yields NOT_FOUND (404), so a merchant admin can distinguish "exists but not mine" from "does not exist" for any entity id. CUJ 4 permits either status, but mixing them per-existence leaks inventory information across merchants. Recommendation: standardise cross-scope id access to 404 in scoped services and note the choice in §4.

- **Severity:** Nit
- **Affected Scope:** Design §3 (audit `ip`), NFR Security; `apps/admin/src/lib/auth.ts` (`getActor`), `controllers/index.ts` (`AuthController.login`)
- **Finding & Recommendation:** Audit IP addresses are spoofable: the actor IP is taken unconditionally from the first `x-forwarded-for` value, with no trusted-proxy configuration. On the directly-exposed dev-server deployment the handover targets, any client can forge the IP recorded against their actions, weakening the audit log's evidentiary value. Recommendation: document the trusted-proxy assumption in §9/NFR and only honour `x-forwarded-for` when a configured proxy is in front of the app.

- **Severity:** Nit
- **Affected Scope:** Design §3 (`gg_gallery_items` — "URLs only"), §6/Risks (gallery URLs); `apps/web/next.config.ts`, `apps/admin/src/server/services/catalogue.service.ts`
- **Finding & Recommendation:** Gallery URL contract contradicts the renderer: CRUD accepts any `imageUrl`, and §3 presents arbitrary external URLs as the MVP image strategy, but `apps/web`'s Next.js image config whitelists only `images.unsplash.com`, so a merchant who pastes a gallery URL from any other host gets a silently broken image on their live site. The Risks table mentions dead links but not this allow-list mismatch. Recommendation: either validate gallery/logo/hero URLs against the renderer's allowed hosts at write time with a clear error, or widen the image config deliberately and record the SSRF/hotlinking trade-off.

- **Severity:** Nit
- **Affected Scope:** Design §7 (preview mechanism), §4 (public endpoints "CORS-open only to the configured web app origin"); `apps/admin/src/server/services/preview.service.ts` (`previewUrl`), `controllers/http.ts` (`withCors`)
- **Finding & Recommendation:** Two overstated transport protections. (1) Preview tokens travel in URL query strings — through browser history, web-server/access logs on both apps, and the admin iframe — and §7/Risks discuss only their 15-minute expiry, not this leakage surface (compounded by the Blocker above). (2) The §4 CORS wording implies origin-based protection, but `withCors` unconditionally stamps the configured web origin regardless of the request's `Origin`, and CORS in any case does not stop non-browser callers from POSTing leads; it should not be presented as part of the public endpoints' security posture. Recommendation: note token-in-URL logging exposure in §7 (and prefer a short-lived, single-purpose exchange or header where feasible), and reword §4 to describe CORS as a browser-integration mechanism, not an access control.

**Lens count: 2 Blocker, 13 Major, 6 Nit (21 findings total).**

### Lens: egm-structural

#### Major

- **Severity**: Major
- **Affected Scope**: `## Risks & Mitigations` (line 477), following `## Non-Functional Requirements` (line 452)
- **Discrepancy Description & Rationale**: This is a non-template H2 inserted in the slot where the template sequence expects only Additional Resources (optional), Future Improvements (optional), and then Detailed Implementation Plan. Elevating it to peer level breaks the prescribed section order, and its content overlaps the Non-Functional Requirements (security, secrets, JWT defaults), creating two places where the same concerns are maintained.

- **Severity**: Major
- **Affected Scope**: `## Current Implementation Status (annex)` (lines 493–514)
- **Discrepancy Description & Rationale**: A second non-template H2 sits inside the specification sequence, before Detailed Implementation Plan (line 516), bracketed by separator rules (lines 491, 514) that give it the visual weight of a main section. The section itself states it is "not part of the specification"; an annex/status note belongs after the main plan or under Additional Resources, not between Non-Functional Requirements and the Detailed Implementation Plan.

#### Nit

- **Severity**: Nit
- **Affected Scope**: Whole scope, lines 1–515 — Additional Resources / Future Improvements
- **Discrepancy Description & Rationale**: Neither optional template section appears anywhere in scope. Omission is permitted because both are optional, so this is not a completeness failure, but their template slots are effectively occupied by the two non-template H2 sections above, leaving no recognised place for resources or future work.

- **Severity**: Nit
- **Affected Scope**: Cross-references throughout, e.g. Open Questions Q1, line 459, lines 350–351, line 500
- **Discrepancy Description & Rationale**: There are no Markdown links or heading anchors in scope. Internal references use inconsistent plain-text styles — "Technical Plan §7", "(see Risks)" (the actual heading is "Risks & Mitigations"), "in Q1", and "§§1–6, 8–10" — none of which is navigable and each of which must be located by search.

- **Severity**: Nit
- **Affected Scope**: `## Open Questions` (lines 88–115) and `## Non-Functional Requirements` (lines 452–475), contrasted with Technical Plan, CUJs, and Alternatives Considered
- **Discrepancy Description & Rationale**: Inconsistent subsection granularity. Technical Plan uses ten numbered H3s, CUJs five H3s, and Alternatives five H3s, but the six Open Questions (Q1–Q6) and the five Non-Functional Requirement topics (Security, Privacy, Performance, Rollout & rollback, Secrets) exist only as bold-lead-in bullets. Those items therefore do not appear in the heading hierarchy or any generated table of contents and cannot be anchored.

- **Severity**: Nit
- **Affected Scope**: `### 3. Data model` table, lines 221 and 223
- **Discrepancy Description & Rationale**: The Notes column is empty for `gg_offers` (line 221) and `gg_notification_logs` (line 223), while all seven other rows are populated. The table is syntactically valid (three columns throughout), but the empty cells break the table's own completeness pattern.

- **Severity**: Nit
- **Affected Scope**: Separator rules, lines 7, 169, 491, and 514
- **Discrepancy Description & Rationale**: The 80-dash thematic break is used inconsistently: after the title header, after the CUJs, and on both sides of the annex, but between no other H2 sections (none before Alternatives Considered at line 397, Non-Functional Requirements at line 452, or Risks & Mitigations at line 477). The breaks therefore do not reliably mark major divisions.

- **Severity**: Nit
- **Affected Scope**: Title header, lines 3–5 (line 3 in particular)
- **Discrepancy Description & Rationale**: Author/Status/Date are rendered as an ordinary bullet list rather than a set-off header block, and the Author line (line 3) is a single unwrapped 151-character line — the only prose line over 80 characters in scope, in a document whose body text otherwise wraps at roughly 76 characters.

- **Severity**: Nit
- **Affected Scope**: H3 labelling under `## Critical User Journeys (CUJs)` (line 117), `## Technical Plan (Architecture)` (line 171), and `## Alternatives Considered` (line 397)
- **Discrepancy Description & Rationale**: Three different H3 naming schemes are used for parallel item lists — "CUJ 1:", bare numbers ("1."), and "Alternative A:" — and the required heading text "Critical User Journeys" is expanded to "Critical User Journeys (CUJs)", deviating from the template's exact heading.

**Lens count: 0 Blockers, 2 Majors, 7 Nits.**

### Lens: egm-style (feature range)

#### Blocker

- Severity: Blocker
- Affected Scope: Current Implementation Status (annex), lines 500-503
- Style Rationale: "exist and follow §§1–6, 8–10 closely" is an uncalibrated claim about existing behaviour. "Closely" has no check, test, or file evidence in the document, and the same annex records a layering exception at lines 511-512 and missing migrations at lines 506-508. CALIBRATE: narrow the claim to the specific structures actually inspected, or cite the verification performed.

#### Major

- Severity: Major
- Affected Scope: The Problem, lines 34-36
- Style Rationale: "too costly and too technical for the vendor" is a blanket claim about all vendors with no cost figure or skill evidence in the document. "Normal website" is imprecise, and "enough rope to break the design" is an idiom that obscures the concrete failure mode. Replace with the measurable cost/effort and the specific design failures intended.

- Severity: Major
- Affected Scope: The Problem, lines 38-41
- Style Rationale: Marketing fluff and subjective judgment: "sold on the feeling of control" states an unmeasurable emotion as the product basis, and "guard rails that keep every site presentable" combines the absolute "every" with the undefined quality "presentable." State the preset controls and the layout constraints instead.

- Severity: Major
- Affected Scope: Goals, lines 66-68, compared with Current Implementation Status, lines 508-510
- Style Rationale: "The whole system runs and is tested end to end" reads in the present tense as tested behaviour, while the annex states the E2E report required by the same goal is "not yet in the repo at the time of drafting." CALIBRATE: mark this explicitly as an unmet goal, not a current state, until the E2E report exists.

- Severity: Major
- Affected Scope: Overview, lines 21-23
- Style Rationale: "Pure frontend" and "holds no database and no business rules" are absolute, uncalibrated characterisations. Sections 1 and 5 assign `apps/web` middleware rewriting, schema caching, revalidation, and last-known-good fallback behaviour, so "no business rules" outruns the document's own description. CALIBRATE: state the narrower verifiable boundary, e.g. no database access and no merchant-data writes.

- Severity: Major
- Affected Scope: Technical Plan §2, lines 200-201; §9, lines 376 and 384
- Style Rationale: Existing-behaviour absolutes — repositories are "the only code that talks to Prisma," env is read in "exactly one file per app," and "nothing is redefined" — are presented as facts with no grep, lint rule, or test evidence supplied in the document. CALIBRATE: label these as design rules to be enforced, or cite the check that verifies them in the current code.

- Severity: Major
- Affected Scope: Technical Plan §8, line 356
- Style Rationale: "International-ish pattern" is imprecise jargon in a validation specification. The "-ish" hedge leaves implementers and testers without the exact phone rule applied to every other field in the same sentence, which is given numerically. Replace with the exact regex or named validation rule.

- Severity: Major
- Affected Scope: Technical Plan §8, lines 363-366
- Style Rationale: "Adding WhatsApp in phase 1.5 means adding one class and one registration line" is an uncalibrated ease claim. It contradicts Alternative E, lines 445-449, which requires Meta WhatsApp Business setup, template approval, and a central-number strategy before any alert can be sent. CALIBRATE: limit the one-class claim to the internal channel interface and list the external setup separately.

- Severity: Major
- Affected Scope: Alternative E, line 444
- Style Rationale: Hyperbole: "Owners live on WhatsApp; a lead alert there is hard to miss" is a colloquial, unprovable behavioural claim with no usage or response-rate evidence in the document. Replace with the factual basis for preferring WhatsApp, if one is recorded, or delete the claim.

- Severity: Major
- Affected Scope: Non-Functional Requirements — Performance, lines 464-468
- Style Rationale: The performance caveat is uncalibrated: "tens of merchants, low request rates" gives no merchant count ceiling, request rate, or latency target against which the no-other-caching/indexing decision can be judged. CALIBRATE: give numeric bounds for merchants and request rate, or remove the implied performance assurance.

#### Nit

- Severity: Nit
- Affected Scope: Goals, lines 45 and 64
- Style Rationale: Subjective quality judgments: "complete parlour site" and "realistic services, prices, gallery and offers" use undefined adjectives. The section list after line 45 already defines completeness; "realistic" should be replaced with the source or range of the seed prices and services, or deleted.

- Severity: Nit
- Affected Scope: Technical Plan §2, line 196
- Style Rationale: Jargon: route handlers are "thin files" with no measurable definition. The following sentence already states the actual rule — delegate to controllers — so "thin" adds no information and can be dropped.

- Severity: Nit
- Affected Scope: Technical Plan §7, lines 341 and 351
- Style Rationale: Filler and uncalibrated superlative: "Consequences, stated plainly:" is a meta-announcement that adds no content, and "the largest open design decision in this document" ranks Q1 against the other open questions with no criterion. Delete the first phrase; qualify or delete "largest."

- Severity: Nit
- Affected Scope: Alternatives Considered, lines 413, 422-423, and 435
- Style Rationale: Subjective intensifiers and synonym redundancy: backup is "trivial," a draft is both a "true draft" and a "real, auditable event" that matches the product language "exactly," and freeform building offers "Maximum vendor control." None is measured. Replace each with the concrete effort, property, or control being compared.

- Severity: Nit
- Affected Scope: Risks & Mitigations — In-memory schema cache, line 486
- Style Rationale: "Fine for MVP scale" is a subjective acceptability judgment with "MVP scale" undefined in the row. CALIBRATE: state the accepted instance count and staleness bound, consistent with the 60-second revalidation already given.

- Severity: Nit
- Affected Scope: Risks & Mitigations — Gallery images, line 489
- Style Rationale: "Hotlinking terms are the merchant's problem" is a dismissive caveat that assigns responsibility without naming any action or decision the merchant takes. RELOCATE: move this to the gallery URL entry step in the admin, as the specific term the merchant accepts when supplying an external URL.

- Severity: Nit
- Affected Scope: Goals, line 59; Current Implementation Status, line 502
- Style Rationale: Buzzword: "pluggable channels" is used twice where the document already has a precise term — channels registered with `NotificationService` implementing the interface defined in §8. Use that term and drop "pluggable."

- Severity: Nit
- Affected Scope: Current Implementation Status (annex), lines 495-498
- Style Rationale: Wordiness and redundancy: "specification of record," "records what the code contains today," and "It is a status note, not part of the specification" restate the annex's status three times in four lines. One sentence stating the annex is non-normative status is sufficient.

**Lens count: 1 Blocker, 9 Major, 8 Nit — 18 findings total.**

--------------------------------------------------------------------------------

## Stage 9 — Implementation Readiness Test

### Lens: egm-implementation-readiness

#### Blocker

1. **Phase 3, Item 5 — Draft depth (Q1), lines 559–567.** The stored-drafts branch is not a plan but a deferral: the plan itself says it is "too large to specify here" and requires a "new design pass." An implementer choosing this branch has no column names or types for the draft site-config JSON or the "published pointer" on `gg_merchants`, no Prisma migration steps, no file list (the schema composer `apps/admin/src/server/services/site-schema.service.ts`, `preview.service.ts`, `merchant.service.ts`, `packages/shared/src/schema.ts`, and the settings/preview UI pages are not named), no publish/discard endpoint signatures, no audit behaviour, and no draft-state edge cases (draft of a disabled merchant, publish conflicts, discarding). Guidance: this branch must return to design and re-enter the plan as specified items before it can be selected; as written, Phase 3 cannot be executed if the owner picks stored drafts.

2. **Phase 3, Item 6 — Bearer-token API auth (Q4), lines 569–573; `apps/admin/src/lib/auth.ts`.** "Accepts an `Authorization: Bearer` token in addition to the cookie, verified by the same function" leaves the core design undecided and, as specified, produces an unusable feature. (a) No token-issuance path is specified: the current login flow returns only `{ user }` and sets the token as an httpOnly cookie, so a non-browser client has no documented way to obtain a bearer token — the plan does not say whether login must also return the token in the body, which would touch `auth.service.ts` and `controllers/index.ts`, neither of which is listed. (b) Precedence when both cookie and header are present is unspecified. (c) Token-kind separation is unaddressed: the existing `verifySession` does not check a `kind` claim, and preview tokens are signed with the same secret and carry a subject, so the plan must explicitly require rejecting `kind: "preview"` tokens as sessions. Guidance: specify issuance, precedence, kind rejection, which routes accept bearer auth, and add a verification check (valid bearer succeeds, preview token as bearer returns 401, cookie still works).

3. **Item 3 (lines 538–544), Verification Plan "Database" (lines 586–588), and § Rollout & rollback (lines 470–472).** The migrate-vs-push decision — which the design itself (§ Rollout, annex lines 506–508) flags as mandatory for handover because the two are "not interchangeable" and no `migrations/` directory is committed — is left open in three places: Item 3 says "Prisma generate/migrate-or-push + seed," and the Verification Plan repeats "migrate/push." No item creates `apps/admin/prisma/migrations/**` or states that `db push` is the handover-supported path, and there are no rollback steps anywhere in the plan: no rollback for a failed/partial migration or seed, and no revert procedure for the Phase 1 code changes. Guidance: decide one path, name the exact commands and any generated migration files in the file list, state the rollback command/procedure for the database step and for each phase, and make the docs (Item 3) and the verification step use that single path.

4. **Verification Plan checks 5 and 7 (lines 597–606); `apps/admin/prisma/seed.ts` (not in any item's file list).** Checks 5 (scope denial against "another merchant") and 7 ("a second merchant slug renders its own name and theme") require two merchants, but the seed creates exactly one merchant (`glow-grace`), and no plan item creates the second one. There is no step saying whether the second merchant is created via the super-admin API (CUJ 1), a seed extension (which would add `seed.ts` to a file list), or manual SQL, nor what its slug, name, palette, or admin credentials are. Guidance: add an explicit fixture step with the second merchant's slug/name/theme and creation method, placed before checks 5 and 7, plus its teardown if it must not remain in the demo data.

#### Major

5. **Phase 1, Item 1 (lines 524–528) — audit-query service.** The service's interface is unspecified: no class/export name (existing services use a class plus a singleton export, e.g. `auditService` in the existing write-side `audit.service.ts`), no method name or signature, and no statement of the semantics that must be preserved from the current `AuditRepository.list` (super admin optional `merchantId` filter, merchant admin pinned to own merchant, `orderBy createdAt desc`, `take: 200`, inclusion of actor email and merchant name). The plan also does not say why a new `audit-query.service.ts` is preferred over extending the existing `audit.service.ts`, risking two audit services with divergent conventions. Listing `route.ts` as touched is unexplained — it already only delegates to `AuditController.list`, so either it needs no change (remove it from the list) or the intended change must be stated. No verification check exercises `GET /api/v1/audit-logs` at all (check 4 inspects the DB row, not the list endpoint or its scoping). Guidance: specify class/export/method signature, the preserved query semantics verbatim, the route file's actual change or its removal from scope, and add an E2E check for the audit list for both roles.

6. **Phase 1, Item 2 (lines 530–534) — `apps/admin/src/lib/env.ts`.** "Refuse the built-in development `JWT_SECRET` default at startup" does not specify the mechanism or the exact comparison: a Zod `.refine`/`.superRefine` on the schema, a post-parse throw next to the existing `safeParse` failure, or a comparison against the literal default string (duplicating that literal outside the schema default, or referencing it from one shared constant). Error message, and whether empty/short non-default secrets are also rejected, are undecided. `.env.example`, which documents the default, is not listed for a warning update. There is no test assertion: the Verification Plan never boots the app with `NODE_ENV=production` plus the default (expect failure), production plus a custom secret (expect success), or development plus the default (expect success). Guidance: pin the mechanism, the single source of the default literal, and the error text; add those three boot cases to the Verification Plan.

7. **Phase 1, Item 3 (lines 538–544) — `README.md`, `docs/DEV_SERVER_SETUP.md`.** The document outline omits decisions the writer must make. "Env files per app" does not name the files or locations (root `.env` vs `apps/admin/.env.local` vs `apps/web/.env.local`) or the per-app variable sets — the web app reads `API_BASE_URL`, `NEXT_PUBLIC_API_BASE_URL`, and `APP_BASE_DOMAIN`, which the existing root `.env.example` does not cover, and neither `.env.example` nor the existing `docker-compose.yml` (Postgres 16, already in the repo) is listed as a file to modify or reference. "Seeded logins" does not state that the values must be copied from `apps/admin/prisma/seed.ts` (the single source) rather than re-typed. "Docker-compose Postgres or local Postgres" presents both without saying the doc must carry both paths or pick one. Guidance: enumerate exact env file paths and variable names per app, cite `seed.ts` as the credential source, state how the existing `.env.example`/`docker-compose.yml`/`docs/SUPABASE_SETUP.md` are reconciled, and give the troubleshooting entries concrete symptom→cause→fix content requirements.

8. **Phase 2, Item 4 (lines 548–555) — `docs/E2E_TEST_REPORT.md`.** Two gaps. (a) No evidence standard: "pass/fail with evidence" does not say what evidence is (exact curl commands and output, SQL queries and results, HTTP status codes, screenshots), so two executors produce incomparable reports and a "pass" is unverifiable after the fact. (b) "Failures found during the run are fixed in the owning module" is an unbounded authorisation to modify any file in any module during a phase whose file boundary is a single document — it voids the Target Scope & File Boundary requirement and means Phase 2 can silently change code that Phase 1 was supposed to freeze. Guidance: define the evidence format per check (command, expected output, actual output), and route fixes back through named plan items with their own file lists, with the report recording which item fixed which failure.

9. **Verification Plan checks 1, 3, and 4 (lines 590–597).** The assertions are not checkable as written. Check 1: no HTTP status, no expected merchant field values, and "ordered sections" without the expected section type sequence or the field that defines order. Check 3: no login endpoint/payload, no statement of how the session is captured for subsequent calls (cookie jar), no merchant-list endpoint path, and "returns all merchants" without the expected count or slugs given the seed. Check 4: no service identifier selection (which seeded service, found how), no `PUT` payload (which field, from what value to what value), and no audit-row query criteria (entity type, action, actor, old/new field names) for the SQL/API assertion. Guidance: for each check give the exact request (method, URL including port, headers, body), the exact expected response fields/values, and the exact DB query with expected row contents.

10. **Verification Plan check 2 (lines 592–594).** The lead-flow check omits the request entirely: no endpoint path (`POST /api/v1/public/sites/glow-grace/leads` is only inferable from §4), no payload (name/phone/service/datetime values that pass the §8 validation), and no expected HTTP status or response body (`201` with the lead id). "One row per channel" does not state how many channels are registered in this build (so the expected row count is unknown) or the exact/substring SKIPPED reason to assert when Telegram is unconfigured. Because §8 specifies notification fan-out is fire-and-forget after the lead write, the check also needs a wait/poll instruction before querying `gg_notification_logs`, or it will flake. Guidance: specify payload, expected status/body, the registered-channel count, the SKIPPED reason assertion, and the polling window.

11. **Verification Plan check 5 (lines 597–598).** "Requesting another merchant's service/lead returns 403 or 404" does not identify the operation. The API surface in §4 has no `GET /services/:id`; the cross-merchant attempt could be a list with a foreign `merchantId` parameter, a `PUT`/`DELETE` on a foreign service id, or a `PATCH` on a foreign lead id — each with different correct behaviour. Accepting "403 or 404" for an unspecified operation makes the check pass under either of two different implementations and cannot catch a regression that swaps one for the other. "Changes nothing" has no verification method (before/after row comparison). Guidance: enumerate each attempted request (method, path, whose id), pin the expected status per request from the §4 error mapping, and state the before/after DB comparison that proves no mutation.

12. **Verification Plan checks 6–8 (lines 599–608).** State management across the checks is unspecified. Check 6 does not give the `POST /preview/token` request body (which concrete palette id from the `packages/shared` registry counts as "a different palette" than the seeded one) nor whether "saving the new palette in settings" is done via the admin UI or `PUT /merchant`, with what payload. Check 6 permanently changes the demo merchant's palette, and no check restores the original palette, so checks 7–8 and the handed-over demo run against mutated state; check ordering dependencies are unstated. Check 7's "renders its own theme" has no observable assertion (which palette-derived marker — CSS variable, class, or style value — must appear in the HTML). Check 8 does not give the disable request (`PATCH /merchants/:id/status` payload) or the merchant id lookup. Guidance: specify token-request and settings-save payloads with concrete registry ids, the HTML theme marker to assert, the disable/enable requests, and a restore step returning the demo merchant to its seeded palette and active state.

13. **Verification Plan, Static checks (lines 610–611).** As written, the check cannot pass: `grep -rn "process.env"` "outside the two env helper files" returns hits in the generated Prisma client under `apps/admin/src/generated/**`, in `apps/admin/prisma/seed.ts`, and in `apps/admin/prisma.config.ts`, none of which the plan excludes or explains. The search root, file globs, and exclusion list are all unspecified. Guidance: rewrite the check as an exact command with an explicit scope (e.g. `apps/*/src` excluding `src/generated`) and a stated disposition for `prisma.config.ts` and `seed.ts` (exempt as tooling, or refactored), so "returns nothing" is achievable and meaningful.

14. **Phase 3, Item 6 — Testimonials (Q5), lines 574–577.** Both branches are under-specified. The removal branch names only `packages/shared/src/schema.ts` and "the web registry," but the type also lives in `apps/web/src/templates/parlour-classic/sections.tsx` (the `TestimonialsSection` component and its import in `registry.ts`) — the plan does not say whether the component file is edited or the component deleted, nor to grep for other references. The "if kept" branch conflates two different outcomes from Q5 — keep the type *reserved* (no code change) versus *implement* testimonials — and for the latter says only "a data source must be designed (merchant-edited rows vs. static props)," leaving the central choice, plus any DB table, admin UI, and composer files, entirely to the implementer. Guidance: split the branches; for removal, list `schema.ts`, `registry.ts`, and `sections.tsx` with the exact edits; for keeping, state explicitly whether it means reserved-only (no work) or a separate design pass.

15. **Phase ordering — Phase 2 (lines 546–555) before Phase 3 (lines 557–577); Verification Plan (lines 580–611).** The phases do not leave the final state verified. Phase 2 produces the E2E report against a codebase that Phase 3 may then change (auth behaviour in `auth.ts`, contract change in `packages/shared/src/schema.ts`, or a stored-draft redesign), invalidating the report, yet the plan contains no step to re-run the Verification Plan or amend `docs/E2E_TEST_REPORT.md` after Phase 3, and no statement of whether handover waits for the Q1/Q4/Q5 decisions or ships with them open. Guidance: either move Phase 3 before Phase 2, or add an explicit post-Phase-3 re-verification step that re-runs all checks and updates the report, and state the handover gate for unresolved owner decisions.

#### Nit

16. **Phase 1, Item 3 (lines 538–544) — run commands and ports.** The plan asserts "ports (admin 3000, web 3001)" but does not name the commands that realise them: the root `package.json` exposes `dev:admin`/`dev:web`/`build` but no combined dev or production-start scripts, the admin app's own `dev`/`start` scripts carry no explicit port flag (3000 is the Next.js default), and only the web app pins `-p 3001`. Guidance: name the exact root or per-app commands for dev and production in the item, so the documentation writer does not have to discover or invent them.

17. **Phase 2, Item 4 (lines 552–555) — E2E report contents.** "The report records the final state only" discards the failure history: which checks failed on first run, what was fixed, and how many re-runs occurred — information the handover reader needs to judge how much the passing result was engineered. Guidance: keep the final-state summary but add a short appendix of initial failures and their fixes.

**Lens count: Blockers: 4 | Majors: 11 | Nits: 2 | Total: 17.**

### Lens: egm-codebase-details

#### Blocker

- Severity: Blocker
- Affected Scope: Current Implementation Status (annex), `apps/admin/src/server/controllers/index.ts` — AuditController (line 139), PublicSiteController.getSchema (line 166), PreviewController.issue (line 185)
- Discrepancy Description & Rationale: Annex states "One layering exception exists: the audit-log list controller calls the audit repository directly instead of going through a service." Code has three controller-to-repository call sites in the same file: `repositories.audit.list(...)`, `repositories.merchants.findBySlug(slug)` in PublicSiteController, and `repositories.merchants.findById(merchantId)` in PreviewController. Annex therefore contradicts the code, and Detailed Implementation Plan item 1 fixes only the audit site, leaving the other two exceptions undocumented and unplanned. Every later reader inherits the false "one exception" state.

- Severity: Blocker
- Affected Scope: Annex claim of compliance with §9; §9 / Verification Plan (lines 609–610); `apps/admin/prisma/seed.ts:6`, `apps/admin/prisma.config.ts:11`, `apps/admin/src/lib/env.ts`, `apps/web/src/lib/env.ts`
- Discrepancy Description & Rationale: §9 states env is read in exactly one file per app and the Verification Plan requires `grep -rn "process.env"` outside the two env helper files to return nothing. Current code already returns hits in `apps/admin/prisma/seed.ts` (`process.env.DATABASE_URL`) and `apps/admin/prisma.config.ts` (`process.env.DIRECT_URL || process.env.DATABASE_URL`). No plan item remediates those files or exempts Prisma tooling, so the annex "follows §§1–6, 8–10 closely" claim is false for §9 and the stated verification check cannot pass as written.

#### Major

- Severity: Major
- Affected Scope: Detailed Implementation Plan items 1, 5, 6 (lines 524, 559–578)
- Discrepancy Description & Rationale: Files are not each marked Create, Modify, or Delete. Item 1 gives one combined "(Create/Modify)" for three paths — `apps/admin/src/app/api/v1/audit-logs/route.ts`, `apps/admin/src/server/controllers/index.ts`, and the new `apps/admin/src/server/services/audit-query.service.ts` — leaving the reader to infer from the word "new" which is Create. Items 5 and 6 name `gg_merchants`, `apps/admin/src/lib/auth.ts`, `packages/shared/src/schema.ts`, and "the web registry" with no Create/Modify/Delete marking at all. This fails the Implementation Readiness Standard target-scope/file-boundary requirement for a Phase 5 write allowlist. Reported once per persona instruction; individual proposed paths are not separately flagged for non-existence where Create is intended.

- Severity: Major
- Affected Scope: Plan item 1; `apps/admin/src/app/api/v1/audit-logs/route.ts`, `apps/admin/src/server/repositories/index.ts` AuditRepository.list
- Discrepancy Description & Rationale: Zero-Decision failure and inaccurate file boundary. The plan says only "move the audit list read behind a service," without the new service's class name, method name/signature, export/singleton pattern (existing services export both a class and a singleton, e.g. `auditService`), or how AuditController must call it. It also lists `route.ts` as a touched file, but that file contains no repository call — it is a two-line delegation to `AuditController.list` — so no change there is explained or needed. Undocumented current behaviour the service must preserve is omitted: `AuditRepository.list` hard-caps at `take: 200`, orders by `createdAt desc`, includes actor email and merchant name, returns all rows for a super admin with no `merchantId`, and uses the sentinel `merchantId: "__none__"` for a merchant actor with null `merchantId`.

- Severity: Major
- Affected Scope: Plan item 2; `apps/admin/src/lib/env.ts:14,25`
- Discrepancy Description & Rationale: Zero-Decision failure. The plan does not name the exact built-in default to refuse — `growly-local-dev-secret-change-me-please` — nor specify the mechanism (Zod refinement vs. post-parse check), the error thrown, whether an explicitly supplied value equal to the default is also refused, or test cases (production+default fails, production+custom passes, development+default passes). The implementer must invent all of these.

- Severity: Major
- Affected Scope: Plan item 3; `README.md`, proposed `docs/DEV_SERVER_SETUP.md`; existing `docker-compose.yml`, `docs/SUPABASE_SETUP.md`, `apps/admin/src/lib/env.ts`, `apps/web/src/lib/env.ts`, `apps/admin/prisma/seed.ts`
- Discrepancy Description & Rationale: The handover item ignores existing sources it must reuse/reconcile and enumerates none of the concrete values it promises to document. It says "docker-compose Postgres or local Postgres" although `docker-compose.yml` already exists (postgres:16-alpine, port 5432, db `growly`) and is not cited as reuse/Modify; it does not mention the overlapping existing `docs/SUPABASE_SETUP.md`. It promises "env files per app" and "seeded logins" without listing them: admin env has 8 keys including `APP_BASE_DOMAIN`, `WEB_APP_URL`, `APP_PORT`; web env has `API_BASE_URL` and `NEXT_PUBLIC_API_BASE_URL`, neither of which appears in §9's env enumeration; seed logins/passwords exist only in `seed.ts` (`admin@getgrowly.local`, `demo@getgrowly.local`). Further, `APP_PORT` in the admin env schema is a dead constant — no script or code consumes it — so documenting it as the port control would be false; admin port 3000 is only the Next.js default.

- Severity: Major
- Affected Scope: Plan item 5 (Q1 stored drafts); `apps/admin/prisma/schema.prisma`, `apps/admin/src/server/services/site-schema.service.ts`, `apps/admin/src/server/services/preview.service.ts`, `apps/admin/src/app/admin/settings/page.tsx`, `apps/admin/src/app/admin/preview/page.tsx`
- Discrepancy Description & Rationale: The stored-draft branch is explicitly not implementation-ready: the plan itself says it is "too large to specify here before the decision." If the owner chooses that branch, no file boundary, schema change for `gg_merchants` (actual file `apps/admin/prisma/schema.prisma`), composer/preview changes, or settings/preview UI changes are specified — the actual files above are never named. The alternative branch is also ambiguous: "update §7 wording in this document" and "record the decision in the plan document" do not state whether those are the same file.

- Severity: Major
- Affected Scope: Plan item 6 (Q4/Q5); `apps/admin/src/lib/auth.ts`, `apps/admin/src/server/controllers/http.ts`, `apps/admin/src/middleware.ts`, `packages/shared/src/schema.ts`, `apps/web/src/templates/parlour-classic/registry.ts`, `apps/web/src/templates/parlour-classic/sections.tsx`
- Discrepancy Description & Rationale: File boundary is incomplete for both conditional changes. Bearer auth names only `auth.ts`, but the cookie is actually consumed by `getActor()` via `withActor` in `controllers/http.ts`, and `middleware.ts` independently reads the cookie and calls `verifySession`; precedence between Bearer and cookie, which surfaces accept Bearer, and token-kind discrimination are unspecified — `verifySession` in `auth.ts` does not check a `kind` claim, while preview tokens are signed with the same secret and carry `kind: "preview"`, so reuse without a kind check is an undocumented edge case. For testimonials removal, the plan names `packages/shared/src/schema.ts` and an imprecise "web registry" (actual path `apps/web/src/templates/parlour-classic/registry.ts`) but omits `sections.tsx`, where `TestimonialsSection` itself is defined and would be orphaned. The "if kept" branch leaves the central design choice — merchant-edited rows vs. static props — open.

- Severity: Major
- Affected Scope: Plan item 4 and Verification Plan E2E checks 2, 5, 7; `apps/admin/prisma/seed.ts`, proposed `docs/E2E_TEST_REPORT.md`
- Discrepancy Description & Rationale: The test plan is not executable without invention. Checks 5 (scope denial) and 7 ("a second merchant slug renders its own name and theme") require a second merchant, but the seed creates exactly one merchant, `glow-grace`, and no plan item specifies a fixture or procedure to create the second merchant. No exact commands, request payloads, cookie/auth handling, or SQL queries are given for any check, and no test infrastructure, mocks, or helpers exist in the repo or are planned. Check 2's "one row per channel" is also unquantified against current code, which registers exactly one channel (Telegram) in `NotificationService`.

- Severity: Major
- Affected Scope: Annex "scoped base repository" claim; `apps/admin/src/server/repositories/base.repository.ts`, `apps/admin/src/server/repositories/index.ts`
- Discrepancy Description & Rationale: The annex overstates scoping coverage and the plan does not document the exceptions the new audit-query service will inherit. `AuditRepository`, `UserRepository`, `NotificationLogRepository`, and `PlatformSettingsRepository` do not extend `MerchantScopedRepository` (each holds a private `prisma` handle), and `MerchantRepository` extends it but none of its methods (`listAll`, `findById`, `findBySlug`, `create`, `update`) use `scopeWhere` or `assertInScope`. Plan item 1 moves the audit list behind a service without noting that the underlying `AuditRepository.list` implements its own ad-hoc super-admin/merchant branching rather than the base-repository pattern.

#### Nit

- Severity: Nit
- Affected Scope: `apps/admin/src/server/controllers/index.ts` PreviewController; `apps/admin/src/config/index.ts` `APP_CONFIG.previewTokenTtlSeconds`
- Discrepancy Description & Rationale: Undocumented hardcoded duplicate in a code path the plan touches for preview: PreviewController returns the literal `expiresInSeconds: 900` instead of `APP_CONFIG.previewTokenTtlSeconds` (900, from `60 * 15`). The plan's preview-related items and the DEV_SERVER_SETUP troubleshooting note on "preview token expiry" do not mention this duplicate constant, so a future TTL change would silently desynchronise the API response.

**Lens count: Blocker 2, Major 8, Nit 1.**

### Lens: egm-style (detailed range)

#### Major

- Severity: Major
- Affected Scope: Lines 551-555, Item 4 — `docs/E2E_TEST_REPORT.md`
- Style Rationale: "the report records the final state only, plus any accepted residual risk" is vague language that sounds precise but is not. "Final state" is undefined (final run, final code, or final pass/fail per check), and recording it "only" suppresses the failure and re-run history that the preceding sentence creates, weakening the report as evidence. "Accepted residual risk" is a defensive caveat with no named acceptor, risk, or acceptance criterion. Action: CALIBRATE — require per-check initial result, failure, fix, and re-run result to be retained, and require any residual risk to name the specific check, the risk, and the person who accepted it.

- Severity: Major
- Affected Scope: Lines 541-544, Item 3 — `docs/DEV_SERVER_SETUP.md`
- Style Rationale: "carries the step-by-step" claims a granularity the plan does not provide. What follows is a topic list (prerequisites, env files, Postgres options, Prisma commands, troubleshooting subjects), not steps: no sequence, no commands, and no expected result per step. "Step-by-step" is filler that overstates the specification; "carries" is a metaphorical filler verb for "contains." Replace with "contains" and either enumerate the actual steps or drop "step-by-step."

- Severity: Major
- Affected Scope: Lines 518-520, Detailed Implementation Plan introduction
- Style Rationale: "phases are ordered so the repo stays buildable after each one" is an uncalibrated claim about future work. No per-phase build check is specified in Phases 1-3; the only build check appears once in the Verification Plan at the end. Action: CALIBRATE — narrow to the ordering intent ("phases are ordered to keep the repo buildable") and name the build command to run after each phase, or remove the guarantee.

- Severity: Major
- Affected Scope: Lines 561-564, Item 5 — Draft depth (Q1)
- Style Rationale: "too large to specify here before the decision" is a subjective size judgment ("too large") used as a defensive caveat to defer specification. No measure is given (files, schema changes, or decisions outstanding), and the reader cannot tell which parts are unspecified beyond the four nouns listed. Action: CALIBRATE — replace "too large" with the enumerated list of decisions that cannot be made before Q1 is answered, or state the estimated scope that makes it too large.

#### Nit

- Severity: Nit
- Affected Scope: Lines 576-578, Item 6 — Testimonials (Q5)
- Style Rationale: "(no version bump needed pre-launch since no external consumer exists yet)" is an uncalibrated claim presented as a settled fact. The scope provides no evidence for "no external consumer exists yet" and no definition of "pre-launch" against which to judge the exception. Action: CALIBRATE — narrow to the verifiable scope, e.g. "no version bump under §[schema versioning rule] while the schema has no consumers outside this repo," if that is the rule relied on.

- Severity: Nit
- Affected Scope: Lines 597-598, Verification Plan, E2E check 5
- Style Rationale: "returns 403 or 404 and changes nothing" combines imprecision with an absolute claim. "403 or 404" leaves the expected result undecided, and "changes nothing" is hyperbole as a test criterion: it does not name the state to be checked (target merchant's service/lead rows, audit log, notification log). Replace with the named records and fields that must be unchanged and a single expected status, or state the rule that decides between 403 and 404.

- Severity: Nit
- Affected Scope: Line 539, Item 3 — `README.md`
- Style Rationale: "boilerplate README" is a subjective quality judgment. It does not state what the current README contains or lacks, which is the factual basis for replacing it. Replace with a factual description, e.g. "the current README, which contains only [named contents]."

- Severity: Nit
- Affected Scope: Lines 561 and 574-575, Items 5-6
- Style Rationale: Jargon and vague passive constructions obscure the required work. "New design pass over" names no deliverable, author, or output file; "a data source must be designed" names no actor, file, or decision criteria for the "merchant-edited rows vs. static props" choice it defers. Both sound like plan steps but specify neither action nor completion condition. Replace with a named deliverable (document, schema change, or decision record) and its owner.

**Lens count: 0 Blockers, 4 Majors, 4 Nits — 8 findings total.**

--------------------------------------------------------------------------------

## Stage 8 — Intermediate Zoom Out

### Lens: egm-zoom-out (second pass, with Stages 5–7 and 9 results in context)

#### Blocker

- **Severity:** Blocker
- **Affected Scope:** Whole document — overall architectural verdict (Overview, §§1–6, Alternatives A–C)
- **Simplicity Rationale:** Raising the combined Stage 5/6/7/9 results to a system-level verdict: the core data architecture survives — one Postgres database, shared schema with `merchant_id`, safe-preset theme keys on the merchant row, one template, and one Telegram channel are all proportionate to tens of merchants and are not implicated by the earlier findings. What does not survive is the boundary architecture around that core: token verification, the public read path, the web cache, and side-effect logging are each broken in a different place, and every headline guarantee in the Goals and CUJs (isolation, deactivation, availability, audit completeness, notification logging, contract evolvability) depends on at least one of those boundaries. The document therefore cannot be approved by fixing findings item-by-item in the implementation plan; §§5–8 need a boundary redesign pass, after which the surviving core makes that pass small.

- **Severity:** Blocker
- **Affected Scope:** §6 Identity, roles and merchant scoping; §2 Layering inside apps/admin; CUJ 4
- **Simplicity Rationale:** Raising the Stage 5 synthetic-public-actor blocker and the Stage 7 preview-token-as-session blocker in combination: merchant isolation is presented as a property of the repository base class ("a new module gets scoping by extending it"), but combined findings show it is actually an emergent property of three unrelated mechanisms — a fabricated `SUPER_ADMIN` actor that bypasses that base class for all public reads, a single `verifySession` that does not check the JWT `kind` claim, and 7-day irrevocable sessions never revalidated against the database — all sharing one secret and one verification path, so their failures are correlated, not defence-in-depth. Fixing any one leaves the other two negating CUJ 4. The simpler architecture is the opposite of the current one: an explicit, narrow public-read repository that never impersonates an admin, and purpose-separated token verification at the auth boundary, so isolation is a property of the code path rather than of three mechanisms happening to align.

- **Severity:** Blocker
- **Affected Scope:** CUJ 5 vs §3 Data model (merchant disable) vs §5 contract rules vs §7 (preview of a disabled merchant)
- **Simplicity Rationale:** Raising the Stage 7 deactivation-vs-cache blocker with new combined reasoning: the design promises two guarantees that are indistinguishable at the only signal the web app receives. Verified in `apps/web/src/lib/schema.ts`, the fallback serves the last-known-good document on *any* non-OK response, so a deliberate 404 for a disabled merchant, a 401 for an invalid preview token, and a transient 500 all mean "serve stale." Simultaneously the opposite guarantee also fails: the cache is in-memory and per-instance, and the page is `force-dynamic`, so after a restart or redeploy — precisely when outages occur — there is no stale copy and CUJ 5 is void. No implementation tweak satisfies both CUJs; the contract itself must distinguish a tombstone (disabled/deleted: evict cache, stay down) from a transient failure (serve stale), and the stale copy must live somewhere that survives a web restart. Until §5 specifies that distinction, CUJ 5 and the §3 disable behaviour are mutually contradictory, not merely individually buggy.

- **Severity:** Blocker
- **Affected Scope:** §5 The site schema contract; Alternative A (rejection rationale); Q5
- **Simplicity Rationale:** Raising the Stage 5 "two-app split asserted, not evidenced" Major to Blocker, because Stages 6 and 7 together do not merely leave it unevidenced — they disprove its premise. The split's entire justification is an independently evolvable, versioned contract, but (i) the contract's actual payload is undefined: in `packages/shared/src/schema.ts`, per-section `props` is `Record<string, unknown>`, and `apps/web` recovers the real types by unchecked casts (`section.props.offers as SchemaOffer[]`, etc. in the template), so producer and consumer are in fact coupled through private knowledge in the schema composer and the template components; (ii) the consumer never checks `schemaVersion` (verified: only the producer sets it), so the version-tolerance claim is inert; and (iii) the contract already carries dead surface (`testimonials`, "template choice" with one template). The current design pays the full distributed-systems cost — cross-origin calls, CORS, preview tokens, two env surfaces, a cache layer — for a contract that delivers none of the evolvability that was the reason for the split. Either simplify to Alternative A for the MVP, or make the contract real (typed per-section props in the shared package, a version gate in apps/web); the middle path is strictly worse than both.

#### Major

- **Severity:** Major
- **Affected Scope:** Goals; Non-Functional Requirements; Risks & Mitigations; Q1/Q3
- **Simplicity Rationale:** A high-altitude issue all earlier lenses missed by treating each residual risk as individually acceptable: the document silently contains two different MVPs. The demo MVP (seeded merchant, local Postgres, E2E report, dev-server handover, production explicitly a Non-Goal) is well served by best-effort audit writes, fire-and-forget notifications, an in-memory cache, and a default JWT secret. The commercial MVP invoked elsewhere ("first paying parlours" in Q1, unconditional guarantee language in the CUJs) is served by none of them. Every accepted risk in the Risks table is justified by appeal to the demo environment ("acceptable on a long-running dev server," "fine for MVP scale"), while every promise is phrased for the commercial one. There is no gate — no list of changes that must land before the first paying merchant, as opposed to before handover. The simplest correction is a decision, not code: declare which MVP this specification governs, and either strip the guarantee language to match the demo mechanisms or promote the transactional/revocability/secret-enforcement items from Risks and Phase 3 into entry criteria for the commercial milestone.

- **Severity:** Major
- **Affected Scope:** §1 System layout; Alternative A rejection rationale; §8 Leads and notifications
- **Simplicity Rationale:** A boundary error the earlier split debate missed: the architecture separates the harmless thing and co-locates the dangerous things. Rendering is split into its own app, but the unauthenticated public surface (schema reads, lead submission) and the authenticated admin surface share one Next.js process, one database, and one deployment in `apps/admin` — so public spam or a public-endpoint fault starves the portal, an admin deployment or compromise takes down every live merchant site, and the stated Alternative A benefit ("the public site cannot be deployed or cached separately" as a reason to split) is not actually obtained, since apps/web can render nothing new without apps/admin answering. The coupling is amplified in the current read path: the site page is `force-dynamic` and both `generateMetadata` and the page component call `fetchSiteSchema`, so each visitor view generates two schema API calls and two full DB compositions. If separation is worth paying for at all, the load/trust boundary between public reads and admin writes is where it buys isolation; the present split buys none of load, trust, or availability isolation.

- **Severity:** Major
- **Affected Scope:** §7 Draft preview and publishing; Alternative C; Open Questions Q1; CUJ 2
- **Simplicity Rationale:** The largest open decision in the document is posed to the owner as a false binary, which none of the earlier stages flagged as a decision-design flaw. Alternative C's Cons assume a stored draft means "every editable entity needs draft state," but verified against `prisma/schema.prisma`, almost everything that defines the site's identity and most of its text — theme keys, hero style, animations, the sections JSON, profile, about, contact and timings — lives on the single merchant row; only services, gallery and offers are separate tables. A segmented draft of that one row (the option the Stage 5 advisory raised) would deliver true preview-then-publish for look, sections, and merchant text, leaving catalogue CRUD immediate, at a fraction of Alternative C's stated cost. Because §7 and Q1 present only "stateless theme-only preview" versus "draft everything," the owner cannot make the informed decision the document asks of them, and CUJ 2's apply-everything-twice flow is the visible symptom of the missing middle option rather than an inherent cost of drafts.

- **Severity:** Major
- **Affected Scope:** Goals (audit and notification guarantees); CUJ 3; §8 Leads and notifications; Risks (audit best-effort, fire-and-forget rows)
- **Simplicity Rationale:** Combining Stage 7's audit-completeness and notification-log findings produces a failure neither shows alone: both of the system's observability pillars are post-hoc, non-transactional, and executed in the same request process as the mutation they record — audit failures are swallowed, notification fan-out is fire-and-forget with no timeout or retry — so a single process death or database hiccup loses the mutation's audit record and the lead's alert record together, and the design contains no reconciliation mechanism of any kind (no outbox, no retry job, no scan for leads with no successful notification). The one durable artefact, a lead row sitting in status NEW, is an implicit work queue that nothing monitors. A product sold on managed reliability thus has no durable "something needs attention" state. The guarantee language in the Goals and CUJ 3 ("a log of *every*…", "*one* log row per channel") must either be dropped to match two best-effort mechanisms, or both mechanisms must be replaced by one transactional pending-effects record; keeping the strong claims on top of the weak mechanisms is an architectural incoherence, not two independent Majors.

- **Severity:** Major
- **Affected Scope:** The Problem; Goals; §5 The site schema contract (merchant document)
- **Simplicity Rationale:** A root-problem gap all earlier lenses missed because they audited internal correctness: the Problem states that customers discover a parlour through Google Maps, Instagram, or word of mouth, and the product's value is turning such a visit into an enquiry — yet the design specifies no way for anyone to know whether that is happening. There is no analytics or enquiry-source capture beyond a static `source: "website"` default, no Open Graph / sharing specification for the link a parlour pastes into Instagram or Maps (the code emits only a basic title/description), no consideration of what subdomain-only addressing under `getgrowly.in` means for search presence, and no merchant-visible view count or conversion figure. Without measurement, the super admin cannot demonstrate value at renewal time and the merchant cannot see the product working — for a rented, subscription-style page, proof of value is not a phase-2 nicety but part of the root problem. At minimum the schema/design should carry share metadata and the lead flow should record a real source, so the first paying merchants generate the evidence the business will be sold on.

**Lens count: Blockers: 3, Majors: 5, Nits: 0 — 8 findings.**

--------------------------------------------------------------------------------

## Cross-Stage Synthesis (Elephant)

### Counts

| Stage | Lens | Blocker | Major | Nit | Total |
| --- | --- | --- | --- | --- | --- |
| 5 | egm-zoom-out | 1 | 7 | 2 | 10 |
| 5 | egm-inventive-catalyst | 0 | 6 | 1 | 7 |
| 6 | egm-comprehension | 2 | 7 | 3 | 12 |
| 7 | egm-design (critic) | 2 | 13 | 6 | 21 |
| 7 | egm-structural | 0 | 2 | 7 | 9 |
| 7 | egm-style | 1 | 9 | 8 | 18 |
| 8 | egm-zoom-out (2nd pass) | 3 | 5 | 0 | 8 |
| 9 | egm-implementation-readiness | 4 | 11 | 2 | 17 |
| 9 | egm-codebase-details | 2 | 8 | 1 | 11 |
| 9 | egm-style | 0 | 4 | 4 | 8 |
| **Total** | | **15** | **72** | **34** | **121** |

### The 15 Blockers, one line each

1. Public endpoints impersonate a SUPER_ADMIN actor to reuse scoped repositories (Stage 5, zoom-out; again Stage 5 inventive-catalyst, Stage 7 critic).
2. The site schema's per-section `props` are never defined — the core contract cannot be paraphrased (Stage 6).
3. Stored section settings → emitted schema sections mapping is unexplained (Stage 6).
4. A preview token presented as the session cookie is accepted as the issuing admin — `verifySession` never checks `kind` (Stage 7, critic).
5. Merchant deactivation is negated by the web cache fallback: disabled sites keep serving on the deliberate 404 (Stage 7, critic).
6. The annex claim "follow §§1–6, 8–10 closely" is uncalibrated against the annex's own exceptions (Stage 7, style).
7. The plan's stored-draft branch is a deferral, not a plan (Stage 9, readiness).
8. The plan's bearer-auth item leaves issuance, precedence, and kind rejection unspecified (Stage 9, readiness).
9. Migrate-vs-`db push` is left open in three places and no rollback steps exist (Stage 9, readiness).
10. E2E checks 5 and 7 need a second merchant that no plan item creates (Stage 9, readiness).
11. The annex's "one layering exception" is false — there are three controller→repository call sites (Stage 9, codebase-details).
12. The env-purity verification grep cannot pass — `prisma/seed.ts` and `prisma.config.ts` read `process.env`, unremediated and unexempted (Stage 9, codebase-details).
13. System-level verdict: the data core survives; the boundary architecture (tokens, public reads, cache, side-effect logging) does not, and every headline guarantee depends on a boundary (Stage 8).
14. Merchant isolation is an emergent property of three correlated mechanisms sharing one secret, not a property of the code path (Stage 8, raising #1 and #4).
15. The two-app split's premise is disproved as built: untyped `props`, no `schemaVersion` check in the consumer, dead contract surface — full split cost, no evolvability (Stage 8, raising Stage 5/6/7 findings).

### Strongest convergences (multiple independent lenses, same defect)

- **Synthetic SUPER_ADMIN public actor** — Stage 5 zoom-out (Blocker), Stage 5 inventive-catalyst (Major), Stage 6 comprehension (Major), Stage 7 critic (Major), Stage 8 (Blocker, combined). Five independent passes.
- **Preview/session token separation** — Stage 7 critic (Blocker), Stage 5 inventive-catalyst (Major, shared secret), Stage 9 readiness + codebase-details (kind rejection unspecified in plan), Stage 8 (Blocker, combined).
- **Cache fallback vs. deactivation & CUJ 5** — Stage 7 critic (Blocker + Major), Stage 5 zoom-out (Major, premature optimisation), Stage 5 inventive-catalyst (Nit), Stage 8 (Blocker, combined).
- **Testimonials dead surface** — Stage 5 zoom-out (Major), Stage 9 readiness (Major), Stage 9 codebase-details (Major), Stage 8 (as part of Blocker #15).
- **Audit/notification guarantee vs. mechanism** — Stage 5 inventive-catalyst (2 Majors), Stage 7 critic (2 Majors), Stage 8 (Major, combined).
- **Platform settings as unconsumed KV** — Stage 5 zoom-out (Major), Stage 6 comprehension (Major), Stage 7 critic (Nit, maintenanceMode dead + §4 auth mismatch).
- **Plan not executable as written** — Stage 9 readiness (4 Blockers, 11 Majors) and Stage 9 codebase-details (2 Blockers, 8 Majors) independently, with overlapping evidence.

*Review collected with EGM. Resolution and the plan-wise implementation plan are in `docs/designs/growly-mvp-plan.md`.*
