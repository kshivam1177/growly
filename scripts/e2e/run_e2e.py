#!/usr/bin/env python3
"""Growly E2E checks E1-E13 (plan section 4) + phase-acceptance probes.

Runs against production-mode apps: admin http://localhost:3000, web
http://localhost:3001, local Postgres. Prints one line per check with
expected vs actual; exit code 0 only if every E-check passes.
Fixture ids come from scripts/e2e/fixture.sh output (env or defaults
re-discovered via the API).
"""
import http.cookiejar
import json
import os
import re
import subprocess
import sys
import time
import urllib.request
import urllib.error

ADMIN = "http://localhost:3000"
WEB = "http://localhost:3001"
ROOT = os.path.expanduser("~/workspace/growly")

results = []  # (id, name, ok, expected, actual)


def record(cid, name, ok, expected, actual):
    results.append((cid, name, ok, expected, actual))
    print(f"[{'PASS' if ok else 'FAIL'}] {cid} {name}\n  expected: {expected}\n  actual:   {actual}")


def client():
    cj = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj)), cj


def req(opener, method, url, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        r.add_header(k, v)
    try:
        with opener.open(r, timeout=30) as resp:
            raw = resp.read().decode()
            return resp.status, (json.loads(raw) if raw and raw.lstrip().startswith(("{", "[")) else raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def sql(query):
    env_file = open(os.path.join(ROOT, "apps/admin/.env")).read()
    url = re.search(r'^DATABASE_URL="?([^"\n]+)"?', env_file, re.M).group(1)
    out = subprocess.run(["psql", url, "-Atc", query], capture_output=True, text=True)
    if out.returncode != 0:
        raise RuntimeError(f"SQL failed: {out.stderr}")
    return out.stdout.strip()


def login(opener, email, password):
    return req(opener, "POST", f"{ADMIN}/api/v1/auth/login", {"email": email, "password": password})


def main():
    # ---- discover fixture ids via API (super admin) ----
    sup, _ = client()
    st, _ = login(sup, "admin@getgrowly.local", "GrowlyAdmin@123")
    assert st == 200, f"super admin login failed: {st}"
    st, merchants = req(sup, "GET", f"{ADMIN}/api/v1/merchants?pageSize=200")
    by_slug = {m["slug"]: m for m in merchants["data"]["items"]}
    glow = by_slug["glow-grace"]
    rose = by_slug["test-rose"]
    st, rose_services = req(sup, "GET", f"{ADMIN}/api/v1/services?merchantId={rose['id']}")
    rose_service_id = rose_services["data"][0]["id"]
    st, rose_leads = req(sup, "GET", f"{ADMIN}/api/v1/leads?merchantId={rose['id']}&pageSize=1")
    rose_lead_id = rose_leads["data"]["items"][0]["id"]

    anon, _ = client()

    # ---- E1 schema ----
    st, doc = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema")
    d = doc.get("data", {}) if isinstance(doc, dict) else {}
    types = [s["type"] for s in d.get("sections", [])]
    ok = (st == 200 and d.get("schemaVersion") == 1
          and d.get("merchant", {}).get("name") == "Glow & Grace Beauty Parlour"
          and types == ["hero", "offers", "about", "services", "gallery", "contact", "leadForm"])
    record("E1", "Public schema for glow-grace",
           ok, "200; schemaVersion 1; name 'Glow & Grace Beauty Parlour'; sections [hero, offers, about, services, gallery, contact, leadForm]",
           f"{st}; schemaVersion {d.get('schemaVersion')}; name {d.get('merchant', {}).get('name')!r}; sections {types}")
    services = next(s["props"]["services"] for s in d["sections"] if s["type"] == "services")
    facial = next(s for s in services if s["name"] == "Signature Glow Facial")

    # ---- E2 lead + notification log ----
    st, lead_resp = req(anon, "POST", f"{ADMIN}/api/v1/public/sites/glow-grace/leads",
                        {"name": "Test User", "phone": "+919999999999", "serviceId": facial["id"],
                         "preferredDateTime": "2026-11-21T10:00:00.000Z", "message": "E2E"})
    lead_id = (lead_resp.get("data") or {}).get("id") if isinstance(lead_resp, dict) else None
    db_status = sql(f"SELECT status FROM gg_leads WHERE id = '{lead_id}'") if lead_id else ""
    notif_rows = []
    deadline = time.time() + 10
    while time.time() < deadline:
        st_n, notifs = req(sup, "GET", f"{ADMIN}/api/v1/notifications?merchantId={glow['id']}")
        notif_rows = [n for n in notifs["data"] if n.get("leadId") == lead_id]
        if len(notif_rows) >= 2:  # one row per registered channel (telegram + email)
            break
        time.sleep(0.5)
    by_channel = {n["channel"]: n for n in notif_rows}
    tg, em = by_channel.get("telegram"), by_channel.get("email")
    ok = (st == 201 and lead_id and db_status == "NEW" and len(notif_rows) == 2
          and tg is not None and tg["status"] == "SKIPPED" and "disabled" in (tg.get("detail") or "")
          and em is not None and em["status"] == "SKIPPED" and "disabled" in (em.get("detail") or ""))
    record("E2", "Public lead -> gg_leads + exactly 1 SKIPPED log row per channel",
           bool(ok), "201 + lead id; gg_leads row status NEW; exactly 2 gg_notification_logs rows (telegram + email), each SKIPPED with detail containing 'disabled'",
           f"{st}; lead {lead_id}; db status {db_status!r}; notif rows {len(notif_rows)}"
           + "".join(f" [{n['channel']} {n['status']}: {n.get('detail')}]" for n in notif_rows))

    # ---- E3 super admin list ----
    st, listing = req(sup, "GET", f"{ADMIN}/api/v1/merchants")
    items = listing["data"]["items"]
    slugs = sorted(m["slug"] for m in items)
    ok = st == 200 and listing["data"]["total"] == 2 and slugs == ["glow-grace", "test-rose"]
    record("E3", "Super admin lists merchants",
           ok, "200; total 2; slugs [glow-grace, test-rose]",
           f"{st}; total {listing['data']['total']}; slugs {slugs}")

    # ---- E4 merchant admin update + audit ----
    demo, _ = client()
    st, _ = login(demo, "demo@getgrowly.local", "GrowlyDemo@123")
    assert st == 200, f"demo login failed: {st}"
    st, upd = req(demo, "PUT", f"{ADMIN}/api/v1/services/{facial['id']}", {"price": 1599})
    st2, audit = req(demo, "GET", f"{ADMIN}/api/v1/audit-logs")
    row = next((r for r in audit["data"]["items"]
                if r["entityType"] == "Service" and r["entityId"] == facial["id"] and r["action"] == "UPDATE"
                and (r.get("newValues") or {}).get("price") == 1599), None)
    ok = (st == 200 and (upd.get("data") or {}).get("price") == 1599 and row is not None
          and (row.get("oldValues") or {}).get("price") == 1499)
    record("E4", "Merchant admin updates own service -> audit old/new",
           bool(ok), "200; price 1599; audit row UPDATE with old_values.price 1499, new_values.price 1599",
           f"update {st} price {(upd.get('data') or {}).get('price')}; audit row "
           + (f"old {(row.get('oldValues') or {}).get('price')} new {(row.get('newValues') or {}).get('price')}" if row else "NOT FOUND"))
    req(demo, "PUT", f"{ADMIN}/api/v1/services/{facial['id']}", {"price": 1499})  # restore

    # ---- E5 cross-scope = 404 ----
    before_price = sql(f"SELECT price FROM gg_services WHERE id = '{rose_service_id}'")
    before_lead = sql(f"SELECT status FROM gg_leads WHERE id = '{rose_lead_id}'")
    st1, _ = req(demo, "PUT", f"{ADMIN}/api/v1/services/{rose_service_id}", {"price": 1})
    st2, _ = req(demo, "PATCH", f"{ADMIN}/api/v1/leads/{rose_lead_id}", {"status": "DONE"})
    st3, svc_list = req(demo, "GET", f"{ADMIN}/api/v1/services?merchantId={rose['id']}")
    own_only = all(s["merchantId"] == glow["id"] for s in svc_list["data"]) and len(svc_list["data"]) > 0
    after_price = sql(f"SELECT price FROM gg_services WHERE id = '{rose_service_id}'")
    after_lead = sql(f"SELECT status FROM gg_leads WHERE id = '{rose_lead_id}'")
    ok = (st1 == 404 and st2 == 404 and own_only and before_price == after_price and before_lead == after_lead)
    record("E5", "Cross-scope id access pinned to 404, no data changed",
           ok, "PUT foreign service 404; PATCH foreign lead 404; ?merchantId= of another merchant ignored (own rows only); target rows unchanged",
           f"PUT {st1}; PATCH {st2}; list own-only {own_only} ({len(svc_list['data'])} rows); price {before_price}->{after_price}; lead {before_lead}->{after_lead}")

    # ---- E6 preview vs publish ----
    st, tok = req(sup, "POST", f"{ADMIN}/api/v1/preview/token", {"merchantId": glow["id"], "paletteId": "sage"})
    token = tok["data"]["token"]
    st_p, prev_doc = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema?preview={token}")
    st_b, pub_before = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema")
    st_u, _ = req(sup, "PUT", f"{ADMIN}/api/v1/merchant?merchantId={glow['id']}", {"themePalette": "sage"})
    st_a, pub_after = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema")
    req(sup, "PATCH", f"{ADMIN}/api/v1/merchant?merchantId={glow['id']}", {"themePalette": "rosewood"})
    ok = (prev_doc["data"]["theme"]["paletteId"] == "sage" and prev_doc["data"].get("preview") is True
          and pub_before["data"]["theme"]["paletteId"] == "rosewood"
          and pub_after["data"]["theme"]["paletteId"] == "sage")
    record("E6", "Draft preview vs publish (palette)",
           ok, "preview doc palette sage + preview:true; public before rosewood; after PUT /merchant public sage (then restored)",
           f"preview {prev_doc['data']['theme']['paletteId']} preview={prev_doc['data'].get('preview')}; "
           f"public before {pub_before['data']['theme']['paletteId']}; after {pub_after['data']['theme']['paletteId']}")

    # ---- E7 web rendering, two merchants ----
    st_g, html_g = req(anon, "GET", f"{WEB}/site/glow-grace")
    st_r, html_r = req(anon, "GET", f"{WEB}/site/test-rose")
    ok = (st_g == 200 and "Glow &amp; Grace Beauty Parlour" in html_g and "#77253d" in html_g
          and st_r == 200 and "Rose Test Salon" in html_r and "#3f6148" in html_r)
    record("E7", "apps/web renders both merchants distinctly",
           ok, "both 200; glow-grace HTML has its name + rosewood --primary #77253d; test-rose has its name + sage --primary #3f6148",
           f"glow {st_g} name={'Glow &amp; Grace Beauty Parlour' in html_g} primary={'#77253d' in html_g}; "
           f"rose {st_r} name={'Rose Test Salon' in html_r} primary={'#3f6148' in html_r}")

    # ---- E9 preview token is not a session ----
    st_t, tok2 = req(sup, "POST", f"{ADMIN}/api/v1/preview/token", {"merchantId": glow["id"], "paletteId": "sage"})
    token2 = tok2["data"]["token"]
    bare, _ = client()
    st_l, _ = req(bare, "GET", f"{ADMIN}/api/v1/leads", headers={"Cookie": f"growly_session={token2}"})
    st_m, _ = req(bare, "GET", f"{ADMIN}/api/v1/merchant", headers={"Cookie": f"growly_session={token2}"})
    st_v, _ = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema?preview={token2}")
    ok = st_l == 401 and st_m == 401 and st_v == 200
    record("E9", "Preview token rejected as session, valid as preview",
           ok, "preview token as growly_session cookie -> 401 on /leads and /merchant; same token as ?preview= -> 200",
           f"leads {st_l}; merchant {st_m}; preview {st_v}")

    # ---- E10 reserved slug ----
    st_r10, _ = req(sup, "POST", f"{ADMIN}/api/v1/merchants",
                    {"name": "Admin Clone", "slug": "admin", "adminEmail": "clone@getgrowly.local",
                     "adminPassword": "GrowlyClone@123"})
    ok = st_r10 == 422 and rose["slug"] == "test-rose"
    record("E10", "Reserved slug rejected; fixture slug created",
           ok, "POST /merchants slug 'admin' -> 422; slug 'test-rose' created by fixture.sh (201)",
           f"admin slug {st_r10}; test-rose exists (id {rose['id']})")

    # ---- E11 audit visibility ----
    st_s, audit_sup = req(sup, "GET", f"{ADMIN}/api/v1/audit-logs?pageSize=200")
    st_d, audit_demo = req(demo, "GET", f"{ADMIN}/api/v1/audit-logs?pageSize=200")
    sup_items = audit_sup["data"]["items"]
    demo_items = audit_demo["data"]["items"]
    sup_has_platform = any(r["merchantId"] is None for r in sup_items)
    demo_own_only = len(demo_items) > 0 and all(r["merchantId"] == glow["id"] for r in demo_items)
    ok = st_s == 200 and st_d == 200 and sup_has_platform and demo_own_only
    record("E11", "Audit list scoping for both roles",
           ok, "super admin sees platform (merchantId null) rows; demo admin sees only glow-grace rows",
           f"super {st_s} rows {len(sup_items)} platform rows {sup_has_platform}; demo {st_d} rows {len(demo_items)} own-only {demo_own_only}")

    # ---- E12 validation probes ----
    st_v1, _ = req(demo, "PATCH", f"{ADMIN}/api/v1/merchant", {"themePalette": "not-a-palette"})
    st_s12, schema_now = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema")
    st_v2, _ = req(demo, "POST", f"{ADMIN}/api/v1/services", {"name": "Bad Price", "price": "abc"})
    st_v3, _ = req(demo, "PATCH", f"{ADMIN}/api/v1/leads/{lead_id}", {"status": "BOGUS"})
    ok = (st_v1 == 422 and st_v2 == 422 and st_v3 == 422
          and schema_now["data"]["theme"]["paletteId"] == "rosewood")
    record("E12", "Validation probes -> 422, nothing persisted",
           ok, "bogus palette 422 + live palette unchanged; price 'abc' 422; bogus lead status 422; no 500s",
           f"palette {st_v1} (live still {schema_now['data']['theme']['paletteId']}); price {st_v2}; status {st_v3}")

    # ---- E8 disabled merchant tombstone (last: it toggles glow-grace) ----
    st_t8, _ = req(sup, "PATCH", f"{ADMIN}/api/v1/merchants/{glow['id']}/status", {"isActive": False})
    st_schema, schema_body = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema")
    code = schema_body.get("code") if isinstance(schema_body, dict) else None
    unavailable = False
    deadline = time.time() + 75
    while time.time() < deadline:
        st_w, html = req(anon, "GET", f"{WEB}/site/glow-grace")
        if "taking a short break" in html:
            unavailable = True
            break
        time.sleep(3)
    st_lead, _ = req(anon, "POST", f"{ADMIN}/api/v1/public/sites/glow-grace/leads",
                     {"name": "While Disabled", "phone": "+919999999997"})
    req(sup, "PATCH", f"{ADMIN}/api/v1/merchants/{glow['id']}/status", {"isActive": True})
    st_back, _ = req(anon, "GET", f"{ADMIN}/api/v1/public/sites/glow-grace/schema")
    back = False
    deadline = time.time() + 75
    while time.time() < deadline:
        st_w, html = req(anon, "GET", f"{WEB}/site/glow-grace")
        if "Glow &amp; Grace Beauty Parlour" in html:
            back = True
            break
        time.sleep(3)
    ok = (st_schema == 410 and code == "SITE_GONE" and unavailable and st_lead == 404
          and st_back == 200 and back)
    record("E8", "Disabled merchant: 410 tombstone, site unavailable, leads 404, re-enable restores",
           ok, "schema 410 SITE_GONE; web serves unavailable page within one revalidation window; lead POST 404; after re-enable schema 200 and site renders again",
           f"schema {st_schema} code {code}; web unavailable {unavailable}; lead {st_lead}; re-enabled schema {st_back} site back {back}")

    failed = [r for r in results if not r[2]]
    print(f"\n== {len(results) - len(failed)}/{len(results)} E-checks passed ==")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
