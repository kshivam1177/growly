# Growly — E2E Test Report (post-EGM plan verification)

**Date:** 20 Nov 2026 · **Plan:** `docs/designs/growly-mvp-plan.md` §4 (checks E1–E13)
**Environment:** local PostgreSQL 16.15, both apps in production mode
(`next start`): admin/API on :3000, web on :3001.
**How run:** `scripts/e2e/fixture.sh` (creates fixture merchant `test-rose`)
→ `scripts/e2e/run_e2e.py` (E1–E12 + E8; E13 is static, run separately)
→ `scripts/e2e/probes.py` (per-phase acceptance probes) →
`scripts/e2e/teardown.sh` (removes `test-rose`, restores `glow-grace`).

## Summary

| Check | Result |
| --- | --- |
| E1 Public schema | ✅ PASS |
| E2 Public lead → DB + exactly 1 SKIPPED notification log | ✅ PASS |
| E3 Super admin lists merchants | ✅ PASS |
| E4 Merchant admin updates own service → audit old/new | ✅ PASS |
| E5 Cross-scope access pinned to 404 | ✅ PASS |
| E6 Draft preview vs publish | ✅ PASS |
| E7 Web renders both merchants distinctly | ✅ PASS (after fix, Appendix A.1) |
| E8 Disabled merchant: 410 tombstone, site down, leads 404, restore | ✅ PASS (after fix, Appendix A.2) |
| E9 Preview token rejected as session, valid as preview | ✅ PASS |
| E10 Reserved slug rejected | ✅ PASS |
| E11 Audit list scoping | ✅ PASS |
| E12 Validation probes → 422 | ✅ PASS |
| E13 Static: build + lint + env-access grep | ✅ PASS |
| Supplementary phase-acceptance probes (10) | ✅ 10/10 PASS |

## Per-check evidence

### E1 — Public schema for glow-grace
- **Request:** `GET http://localhost:3000/api/v1/public/sites/glow-grace/schema`
- **Expected:** 200; `schemaVersion` 1; name "Glow & Grace Beauty Parlour"; sections `[hero, offers, about, services, gallery, contact, leadForm]`.
- **Actual:** 200; schemaVersion 1; name matched; sections `['hero', 'offers', 'about', 'services', 'gallery', 'contact', 'leadForm']`. ✅

### E2 — Public lead → gg_leads + exactly 1 SKIPPED notification log
- **Request:** `POST /api/v1/public/sites/glow-grace/leads` (valid name/phone/service), then poll `GET /api/v1/notifications?merchantId=<glow-grace>` as super admin and inspect `gg_leads` / `gg_notification_logs`.
- **Expected:** 201 + lead id; lead row status `NEW`; exactly 1 notification-log row, status `SKIPPED`, detail containing "disabled".
- **Actual:** 201, lead `cmwo4071b000b96zsdm8c3inc`; DB status `NEW`; 1 row: `SKIPPED: Telegram disabled for merchant`. ✅

### E3 — Super admin lists merchants
- **Request:** login `admin@getgrowly.local`; `GET /api/v1/merchants`.
- **Expected:** 200; total 2; slugs `[glow-grace, test-rose]`.
- **Actual:** 200; total 2; slugs matched. ✅

### E4 — Merchant admin updates own service → audit old/new
- **Request:** login `rose@getgrowly.local`; `PUT /api/v1/services/<fixture-service>?merchantId=<test-rose>` with price 1499 → 1599; read `gg_audit_logs`.
- **Expected:** 200, price 1599; audit row `UPDATE` with `old_values.price` 1499, `new_values.price` 1599.
- **Actual:** update 200 price 1599; audit row old 1499 new 1599. ✅

### E5 — Cross-scope id access pinned to 404
- **Request:** as demo (glow-grace) admin: `PUT /api/v1/services/<test-rose-service>?merchantId=<glow-grace>`; `PATCH /api/v1/leads/<test-rose-lead>`; `GET /api/v1/services?merchantId=<test-rose>`; verify target rows in DB.
- **Expected:** 404 / 404; foreign `?merchantId=` ignored (own rows only); target service price and lead status unchanged.
- **Actual:** PUT 404; PATCH 404; list own-only (8 rows); price 1299 → 1299; lead `NEW` → `NEW`. ✅

### E6 — Draft preview vs publish (palette)
- **Request:** as demo admin `POST /api/v1/merchant/preview-token` with palette override `sage`; `GET …/schema?preview=<token>`; compare public schema before/after `PUT /api/v1/merchant` palette `sage` (restored to `rosewood` by the check).
- **Expected:** preview document palette `sage` + `preview: true`; public before `rosewood`; after publish public `sage`.
- **Actual:** preview sage, preview=true; public before rosewood; after sage. ✅

### E7 — apps/web renders both merchants distinctly
- **Request:** `GET http://localhost:3001/site/glow-grace` and `/site/test-rose`.
- **Expected:** both 200; glow-grace HTML contains its name and rosewood `--primary` `#77253d`; test-rose its name and sage `--primary` `#3f6148`.
- **Actual (final run):** glow 200 name ✓ primary ✓; rose 200 name ✓ primary ✓. ✅ (First run failed on a check-harness detail — Appendix A.1.)

### E8 — Disabled merchant tombstone
- **Request:** as super admin `PATCH /api/v1/merchants/<glow-grace>/status {isActive:false}`; poll public schema and web page; `POST` a lead; re-enable; poll again.
- **Expected:** schema 410 with code `SITE_GONE`; web serves the unavailable page within one revalidation window; lead POST 404; after re-enable schema 200 and the site renders again.
- **Actual (final run):** schema 410 code `SITE_GONE`; web unavailable ✓; lead 404; re-enabled schema 200, site back ✓. ✅ (First run exposed a real product bug — Appendix A.2.)
- **Stale-content half (CUJ 5), run separately:** with glow-grace rendered, the admin app was stopped entirely; `GET http://localhost:3001/site/glow-grace` still returned 200 with the merchant's content (last-known-good), then the admin app was restarted. ✅

### E9 — Preview token rejected as session, valid as preview
- **Request:** issue a preview token; send it as the `growly_session` cookie to `GET /api/v1/leads` and `GET /api/v1/merchant`; send it as `?preview=` to the public schema endpoint.
- **Expected:** 401 / 401 as a session; 200 as a preview.
- **Actual:** leads 401; merchant 401; preview 200. ✅

### E10 — Reserved slug rejected; fixture slug created
- **Request:** as super admin `POST /api/v1/merchants` with slug `admin`; fixture merchant `test-rose` created by `fixture.sh`.
- **Expected:** 422 for `admin`; `test-rose` created (201).
- **Actual:** admin slug 422; test-rose exists (id `cmwo3zgq2000196zswmbup4au`). ✅

### E11 — Audit list scoping
- **Request:** `GET /api/v1/audit` as super admin and as demo merchant admin.
- **Expected:** super admin sees platform rows (`merchantId` null); demo admin sees only glow-grace rows.
- **Actual:** super 200, platform rows present; demo 200, own-only. ✅

### E12 — Validation probes → 422, nothing persisted
- **Request:** as rose admin: `PUT /api/v1/merchant?merchantId=<test-rose>` with bogus palette; `PUT` service with price `"abc"`; `PATCH` lead with bogus status.
- **Expected:** 422 / 422 / 422; live palette unchanged; no 500s.
- **Actual:** palette 422 (live still rosewood); price 422; status 422. ✅

### E13 — Static checks
- **Commands:** `npm run build` at repo root; `npm run lint` in `apps/admin` and `apps/web`; `grep -rn "process.env" apps/admin/src apps/web/src --include='*.ts' --include='*.tsx' | grep -v "src/lib/env.ts" | grep -v "src/generated"`.
- **Expected:** build succeeds; lint clean; grep returns nothing (all env access via the central helpers).
- **Actual:** both apps compiled successfully; both lints clean; grep returned no lines. ✅

## Supplementary phase-acceptance probes (`scripts/e2e/probes.py`, 10/10)

| Probe (plan step) | Evidence |
| --- | --- |
| Pagination (4.2) | 60 SQL-inserted leads → `GET /leads?merchantId=<rose>&page=1&pageSize=50` total 61; page 2 size 11. |
| Transactional merchant create (1.4) | Duplicate admin email → 422; merchant count 2 → 2 (no orphan). |
| Image-host allow-list (2.5) | `images.unsplash.com` URL → 201; `example.com` → 422 naming the allowed hosts. |
| Honeypot (5.1) | Lead with `company` filled → fake 201 `{id:"ok"}`; lead count unchanged. |
| Public lead rate limit (5.1) | 12 rapid posts: 201 ×10 then 429 ×2 (first clean run). |
| Lead deletion (5.3) | `DELETE /leads/<id>` → 200; row gone; `Lead/DELETE` audit row written. |
| Audit survives user deletion (5.2) | User deleted by SQL → audit row kept, `actor_user_id` NULL (SetNull), `actor_email` snapshot intact. |
| Failed-login + preview audits (0.5 / 0.1) | 3 failed logins on an existing account → exactly 3 new `LOGIN` audit rows with `result:"failure"`, no password material; ≥1 `PreviewToken CREATE` row. |
| Session revalidation + change-password (4.3) | Deactivated user's live session → 401; `POST /auth/change-password` 200; new password logs in, old → 401; password restored to the seeded value afterwards. |
| Login throttle (0.5) | 11 bad logins for a fresh throwaway email: 401 ×10, then 429. |

**Telegram failure + re-drive (steps 3.1–3.3), run as a separate segment:**
admin restarted with `TELEGRAM_BOT_TOKEN` set to a dummy value and Telegram
enabled on `test-rose` with a dummy chat id. `api.telegram.org` is
unreachable from this VM, so the send hung and the 5 s `AbortSignal`
timeout fired: the lead POST still returned 201 in 80 ms (fire-and-forget
isolation), and the log row was written as `FAILED — "The operation was
aborted due to timeout"`. `POST /api/v1/notifications/<id>/retry` as the
merchant admin returned 200 and created a **second** log row for the lead
(a new attempt, also FAILED). Merchant settings and the admin process were
restored afterwards.

**Schema version gate (step 2.2), separate segment:** a second web instance
pointed at a stub API returning `schemaVersion: 99` served the unavailable
page and never rendered the future document.

**Boot guard (step 0.2), separate segment:** production + the built-in
dev-default `JWT_SECRET` → requests fail and the log names `JWT_SECRET`;
production + a custom secret → 200; development + dev default → 200.

**Seed guard (step 0.3), separate segment:** against a scratch database,
`NODE_ENV=production` seed without `SEED_PASSWORD_*` → exit 1 with a
refusal naming the missing variable, zero users written; with both
variables set → seed succeeds with those passwords. Scratch DB dropped.

## Owner decisions and the Telegram SENT path (plan §6)

Decisions **D1–D8 were all still open** at verification time; the build
proceeded on the plan's recommended defaults (D2 two-app split kept; D5(b)
testimonials type documented as reserved with no producer; D6(b) audit
wording downgraded to best-effort; D7(a) hardened fire-and-forget, no
outbox; D8 deletion path + privacy notice, no retention period; Phase 8
not built).

The Telegram **SENT** path is **unverified** (no bot token was available).
The Telegram **SKIPPED** path is **verified** (E2), and the FAILED path
plus retry re-drive are verified (segment above).

## Prior evidence — pre-EGM baseline

Before the EGM plan, checks **a–g** (public site renders, admin login,
merchant CRUD, lead capture, Telegram-skip logging, cross-merchant
isolation basics, build) passed **8/8** against local Postgres; that run is
superseded by E1–E13 above, which pin stricter expectations (404
cross-scope, 410 `SITE_GONE`, exactly-one SKIPPED log row). Recorded here
as prior evidence per step 7.2.

## Appendix A — First-run failures, fixes, re-runs

**A.1 — E7 name match (check harness, not product).** First run: FAIL —
the check searched the served HTML for the raw merchant name
`Glow & Grace…`; React escapes `&` as `&amp;`, so the literal string never
appears. Fix: the runner now matches the HTML-escaped name. Re-run: E7
PASS. No product code changed.

**A.2 — E8 tombstone swallowed by Next's fetch cache (product bug, fixed
in owning Phase 2, step 2.3).** First run: FAIL — the API returned 410
correctly, but apps/web kept serving the disabled merchant's site
indefinitely: Next's Data Cache retains the stale entry when a
revalidation response is non-200, so the 410 never reached the app's
tombstone handler. Fix (`apps/web/src/lib/schema.ts`): the 60-second
freshness window moved into the app's own last-known-good cache and the
schema fetch now uses `cache: "no-store"`; past the window every render
re-checks with the API, a 410 deletes the cache entry and serves the
unavailable page, and a failed fetch still falls back to last-known-good
(CUJ 5). Re-run: full suite 12/12 PASS, including E8 in both directions.

**A.3 — Probe-script corrections (harness only).** The supplementary
probes initially failed on their own bugs: list responses are nested
under `data`; the audit column is `entity_type` (not `entity`); failed
logins are audited as action `LOGIN` with `new_values.result="failure"`;
`gg_users.permissions` is a Postgres array; and the in-memory login/lead
rate buckets stay warm for their window across probe re-runs (the clean
transitions — 201 ×10 → 429 and 401 ×10 → 429 — were recorded on first
clean runs). All probes were made self-contained and re-run: 10/10 PASS.
No product code changed.

**A.4 — Admin restart race (operations only).** One restart during the
Telegram segment raced the old process (port still bound), so the first
probe hit the previous process and its warm rate-limit bucket. The old
process was killed, the port verified free, and the segment re-run
cleanly. No product code changed.

## Appendix B — Environment notes

- This VM had been replaced since the baseline run: PostgreSQL was
  installed fresh (16.15), and the `growly` database was created,
  migrated (`20261119214143_init`, `20261119220818_audit_actor_snapshot`)
  and seeded from scratch. The baseline's leftover `radiance` test
  merchant was **not present** in this database — nothing to clean.
- The local `apps/admin/.env` previously carried the built-in dev-default
  `JWT_SECRET`; it was rotated to a fresh random value (not recorded here)
  so the production boot guard (step 0.2) passes. Seeded account
  credentials were not changed.
- `/etc/hosts` is read-only in this VM, so the Telegram failure segment
  used the network's natural unreachability of `api.telegram.org`
  instead of a hosts blackhole; this exercised the same timeout path.
- After teardown, the database contains only the seeded demo merchant
  `glow-grace` (active, palette `rosewood`), and both apps were left
  running in production mode.

---

## Re-run — email channel + fresh local DB (20 Nov 2026)

**Scope of this run:** the email notification channel was added
(merchant-level config on `gg_merchants` + platform defaults in
`gg_platform_settings`; migration
`20261120031846_add_merchant_email_notification_config`), and the whole
gate was re-run from scratch on a fresh local database. The previous
run's content above is unchanged.

**Environment:** this VM had been replaced again — PostgreSQL 16.15 was
installed fresh, the `growly` database was created, migrated
(`prisma migrate deploy`: init + audit-actor-snapshot + the new email
migration) and seeded from scratch. Both apps ran in production mode
(admin :3000, web :3001). Harness: `scripts/e2e/fixture.sh` →
`scripts/e2e/run_e2e.py` → `scripts/e2e/probes.py` →
`scripts/e2e/email_e2e.py` (new) → `scripts/e2e/teardown.sh`.
The admin app was restarted once before the E14 segment to reset the
in-memory lead rate-limit bucket that the probes segment had exhausted
(same operations note as A.4 — no product code changed).

### E1–E13 (E2 expectation updated for the second channel)

| Check | Expected | Actual | Result |
| --- | --- | --- | --- |
| E1 Public schema | 200; schemaVersion 1; "Glow & Grace Beauty Parlour"; sections [hero, offers, about, services, gallery, contact, leadForm] | 200; schemaVersion 1; name matched; sections matched | ✅ PASS |
| E2 Public lead → DB + notification logs | 201 + lead id; gg_leads row NEW; exactly **2** gg_notification_logs rows — 1 per channel (telegram + email), each SKIPPED with detail containing "disabled" | 201; lead `cmwoeu0wb000c5czsl9eb1o5p`; DB status NEW; 2 rows: `email SKIPPED: Email notifications disabled for merchant`, `telegram SKIPPED: Telegram disabled for merchant` | ✅ PASS |
| E3 Super admin lists merchants | 200; total 2; slugs [glow-grace, test-rose] | 200; total 2; slugs matched | ✅ PASS |
| E4 Merchant admin updates own service → audit old/new | 200; price 1599; audit UPDATE old 1499 / new 1599 | update 200 price 1599; audit row old 1499 new 1599 | ✅ PASS |
| E5 Cross-scope access pinned to 404 | PUT foreign service 404; PATCH foreign lead 404; foreign ?merchantId= ignored; rows unchanged | PUT 404; PATCH 404; own-only list (8 rows); price 1299→1299; lead NEW→NEW | ✅ PASS |
| E6 Draft preview vs publish | preview palette sage + preview:true; public before rosewood; after publish sage (restored) | preview sage preview=True; before rosewood; after sage | ✅ PASS |
| E7 Web renders both merchants distinctly | both 200; own name + own palette --primary (#77253d / #3f6148) | glow 200 name ✓ primary ✓; rose 200 name ✓ primary ✓ | ✅ PASS |
| E8 Disabled merchant tombstone | schema 410 SITE_GONE; web unavailable within one window; lead 404; re-enable restores | schema 410 code SITE_GONE; web unavailable ✓; lead 404; re-enabled 200, site back ✓ | ✅ PASS |
| E9 Preview token rejected as session | cookie use → 401 on /leads and /merchant; ?preview= → 200 | leads 401; merchant 401; preview 200 | ✅ PASS |
| E10 Reserved slug rejected | slug `admin` → 422; `test-rose` created by fixture | admin slug 422; test-rose exists | ✅ PASS |
| E11 Audit list scoping | super admin sees platform rows; demo admin sees only glow-grace rows | super 200, 14 rows, platform rows present; demo 200, 8 rows, own-only | ✅ PASS |
| E12 Validation probes → 422 | bogus palette / price "abc" / bogus lead status → 422, nothing persisted | palette 422 (live still rosewood); price 422; status 422 | ✅ PASS |
| E13 Static checks | root `npm run build` passes; `npm run lint` clean in both apps; env-access grep returns nothing | both apps compiled successfully; both lints clean; grep 0 lines | ✅ PASS |
| Supplementary probes (probes.py) | 10 phase-acceptance probes | 10/10 PASS (pagination total 61; transactional merchant create; image-host allow-list; honeypot; rate limit 429; lead delete + audit; audit survives user deletion; failed-login + preview audits; session revalidation + change-password; login throttle 429) | ✅ PASS |

### E14 — Email channel (new; `scripts/e2e/email_e2e.py`)

Mock email service: a local HTTP server on :4010 recording request
headers/body and returning 200.

| Check | Expected | Actual | Result |
| --- | --- | --- | --- |
| E14a Platform config used | Platform settings pointed at the mock (token `test-token`, sender config `plat-1`); glow-grace email enabled, NO merchant-level config → mock receives POST with `Authorization: Bearer test-token`, body senderConfigId `plat-1`, to = hello@glowgrace.example; email log SENT | lead 201; mock auth `Bearer test-token`; senderConfigId `plat-1`; to `hello@glowgrace.example`; log SENT | ✅ PASS |
| E14b Merchant override wins | Merchant's own config set (token `merch-token`, sender config `merch-9`) → mock receives those; email log SENT | lead 201; mock auth `Bearer merch-token`; senderConfigId `merch-9`; log SENT | ✅ PASS |
| E14c Disabled → SKIPPED | emailNotifyEnabled=false → email log SKIPPED "disabled"; mock receives nothing new | lead 201; log SKIPPED (Email notifications disabled for merchant); mock count 2 → 2 | ✅ PASS |
| E14d Service down → FAILED | Mock stopped, email enabled → email log FAILED; lead POST still 201; telegram row for the same lead unaffected | lead 201; email log FAILED (fetch failed); telegram log SKIPPED | ✅ PASS |

After E14: glow-grace restored (email disabled, merchant email config
cleared) and the platform email settings were set back to "".

### SQL bootstrap path (queries/001 + queries/002) — verified in this run

- `queries/001-create-tables.sql` (pg_dump --schema-only of the migrated DB,
  cleaned, `_prisma_migrations` excluded) and `queries/002-data-seed.sql`
  (seed-equivalent data in FK-safe order) were applied to a scratch
  database `growly_sqltest` with `psql -v ON_ERROR_STOP=1`: **both files
  ran with zero errors** (9 gg_ tables; 1 merchant, 2 users, 8 services,
  6 gallery items, 2 offers, 6 platform settings).
- A temporary admin instance on :3002 pointed at `growly_sqltest`
  proved: super-admin login works; `GET /api/v1/public/sites/glow-grace/schema`
  returned schemaVersion 1 with the demo merchant and all 7 sections; a
  lead POST created a `gg_leads` row (NEW) plus 2 notification rows
  (email SKIPPED, telegram SKIPPED).
- The scratch database was dropped and the temporary instance stopped.
  The main database was reset to the pristine seeded state before the
  dumps were taken (migrate deploy + seed: glow-grace only, rosewood,
  active, 0 leads) and both apps were left running against it.

**Decisions D1–D8:** still open at this run; the same recommended
defaults as the previous run were applied. **Telegram SENT path:**
unverified (no bot token); the SKIPPED path is verified. **Email SENT
path:** verified against a local mock implementing the assumed contract
documented in `docs/TELEGRAM_BOT_SETUP.md` — the real email service was
not available to test against.
