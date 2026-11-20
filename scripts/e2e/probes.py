#!/usr/bin/env python3
"""Phase-acceptance probes that complement E1–E13 (plan §3 per-phase
acceptance checks not covered by the main runner). Run AFTER fixture.sh
and the main runner. Prints [PASS]/[FAIL] lines with evidence."""
import http.cookiejar, json, subprocess, sys, time, urllib.request, urllib.error

ADMIN = "http://localhost:3000/api/v1"
PSQL = ["psql", "-h", "localhost", "-U", "growly", "-d", "growly", "-Atc"]
ENV = {"PGPASSWORD": "growly", "PATH": "/usr/bin:/bin:/usr/local/bin"}

results = []
def report(name, ok, detail):
    results.append(ok)
    print(f"[{'PASS' if ok else 'FAIL'}] {name}\n  {detail}", flush=True)

def sql(q):
    r = subprocess.run(PSQL + [q], capture_output=True, text=True, env=ENV)
    return r.stdout.strip()

def client():
    cj = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

def req(op, method, url, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    if data: r.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items(): r.add_header(k, v)
    try:
        with op.open(r, timeout=20) as resp: return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read() or b"{}")
        except Exception: return e.code, {}
    except Exception as e:
        return -1, {"error": str(e)}

def login(op, email, pw):
    return req(op, "POST", f"{ADMIN}/auth/login", {"email": email, "password": pw})

rose_id = sql("SELECT id FROM gg_merchants WHERE slug='test-rose'")
glow_id = sql("SELECT id FROM gg_merchants WHERE slug='glow-grace'")

# ---- Pagination (4.2): insert 60 leads for test-rose, read pages ----------
before = int(sql(f"SELECT count(*) FROM gg_leads WHERE merchant_id='{rose_id}'"))
sql(f"""INSERT INTO gg_leads (id, merchant_id, name, phone, status, created_at, updated_at)
        SELECT 'pgtest' || g, '{rose_id}', 'Page Test ' || g, '90000000' || lpad(g::text, 2, '0'),
               'NEW', now(), now() FROM generate_series(1, 60) g""")
op = client(); login(op, "admin@getgrowly.local", "GrowlyAdmin@123")
st, p1 = req(op, "GET", f"{ADMIN}/leads?merchantId={rose_id}&page=1&pageSize=50")
st2, p2 = req(op, "GET", f"{ADMIN}/leads?merchantId={rose_id}&page=2&pageSize=50")
p1d, p2d = p1.get("data", p1), p2.get("data", p2)
total = p1d.get("total"); page2_len = len(p2d.get("items", []))
report("PAGINATION leads pages (step 4.2)",
       st == 200 and total == before + 60 and page2_len == (before + 60) - 50,
       f"expected total {before + 60}, page2 size {(before + 60) - 50}; actual total {total}, page2 size {page2_len}")
sql("DELETE FROM gg_leads WHERE id LIKE 'pgtest%'")

# ---- 1.4 transactional merchant creation -----------------------------------
merchants_before = int(sql("SELECT count(*) FROM gg_merchants"))
st, b = req(op, "POST", f"{ADMIN}/merchants", {
    "name": "Dup Mail Salon", "slug": "dup-mail-salon", "category": "Beauty Parlour",
    "adminEmail": "demo@getgrowly.local", "adminPassword": "Whatever@123", "adminName": "Dup"})
merchants_after = int(sql("SELECT count(*) FROM gg_merchants"))
report("TX merchant create with duplicate admin email (step 1.4)",
       st in (400, 409, 422) and merchants_after == merchants_before,
       f"expected 4xx + no orphan merchant; actual status {st}, merchants {merchants_before} -> {merchants_after}")

# ---- 2.5 image host allow-list ---------------------------------------------
rose = client(); login(rose, "rose@getgrowly.local", "GrowlyRose@123")
st_ok, _ = req(rose, "POST", f"{ADMIN}/gallery?merchantId={rose_id}",
               {"imageUrl": "https://images.unsplash.com/photo-1560066984-138dadb4c035", "caption": "ok"})
st_bad, bbad = req(rose, "POST", f"{ADMIN}/gallery?merchantId={rose_id}",
                   {"imageUrl": "https://example.com/x.jpg", "caption": "bad"})
report("IMAGE HOST allow-list (step 2.5)", st_ok == 201 and st_bad == 422,
       f"expected unsplash 201, example.com 422; actual {st_ok} / {st_bad} ({bbad.get('error', '')})")
sql(f"DELETE FROM gg_gallery_items WHERE merchant_id='{rose_id}'")

# ---- 5.1 honeypot -----------------------------------------------------------
leads_before = int(sql("SELECT count(*) FROM gg_leads"))
pub = client()
st, b = req(pub, "POST", f"{ADMIN}/public/sites/test-rose/leads",
            {"name": "Bot", "phone": "9000000001", "company": "spammy"})
leads_after = int(sql("SELECT count(*) FROM gg_leads"))
report("HONEYPOT lead dropped silently (step 5.1)", st == 201 and leads_after == leads_before,
       f"expected fake 201 + no row; actual {st}, leads {leads_before} -> {leads_after}")

# ---- 5.1 rate limit ----------------------------------------------------------
codes = []
for i in range(12):
    st, _ = req(pub, "POST", f"{ADMIN}/public/sites/test-rose/leads",
                {"name": f"RL {i}", "phone": "9000000002"})
    codes.append(st)
report("RATE LIMIT public leads (step 5.1)", 429 in codes,
       f"expected a 429 within 12 rapid posts; actual codes {codes}")
sql(f"DELETE FROM gg_leads WHERE merchant_id='{rose_id}' AND name LIKE 'RL %'")

# ---- 5.3 lead deletion --------------------------------------------------------
sql(f"""INSERT INTO gg_leads (id, merchant_id, name, phone, status, created_at, updated_at)
        VALUES ('deltest1', '{rose_id}', 'Delete Me', '9000000003', 'NEW', now(), now())""")
st, _ = req(rose, "DELETE", f"{ADMIN}/leads/deltest1?merchantId={rose_id}")
gone = sql("SELECT count(*) FROM gg_leads WHERE id='deltest1'")
audit = sql("SELECT count(*) FROM gg_audit_logs WHERE entity_type='Lead' AND entity_id='deltest1' AND action='DELETE'")
report("LEAD DELETE + audit (step 5.3)", st == 200 and gone == "0" and int(audit) >= 1,
       f"expected 200, row gone, DELETE audit row; actual {st}, remaining {gone}, audit rows {audit}")

# ---- 5.2 audit survives user deletion -----------------------------------------
sql(f"""INSERT INTO gg_users (id, merchant_id, email, password_hash, name, role, permissions, is_active, created_at, updated_at)
        VALUES ('deluser1', '{rose_id}', 'gone@getgrowly.local', 'x', 'Gone User', 'MERCHANT_ADMIN', ARRAY[]::text[], true, now(), now())""")
sql(f"""INSERT INTO gg_audit_logs (id, merchant_id, actor_user_id, actor_email, actor_role, entity_type, entity_id, action, created_at)
        VALUES ('delog1', '{rose_id}', 'deluser1', 'gone@getgrowly.local', 'MERCHANT_ADMIN', 'Service', 'x', 'UPDATE', now())""")
sql("DELETE FROM gg_users WHERE id='deluser1'")
row = sql("SELECT actor_user_id IS NULL AND actor_email='gone@getgrowly.local' FROM gg_audit_logs WHERE id='delog1'")
report("AUDIT survives user deletion (step 5.2)", row == "t",
       f"expected audit row kept, actor_user_id NULL, actor_email snapshot kept; actual predicate {row}")
sql("DELETE FROM gg_audit_logs WHERE id='delog1'")

# ---- 0.5 failed-login audits + preview issuance audit -------------------------
# One failed login against an EXISTING account (audited by design; failures
# for unknown emails are throttled but not audited — the audit row needs a
# real actor).
_before = int(sql("SELECT count(*) FROM gg_audit_logs WHERE entity_type='User' AND action='LOGIN' AND new_values->>'result'='failure'"))
for _ in range(3):
    _bad = client(); login(_bad, "demo@getgrowly.local", "WrongPass@9")
audit_failed = int(sql("SELECT count(*) FROM gg_audit_logs WHERE entity_type='User' AND action='LOGIN' AND new_values->>'result'='failure'")) - _before
audit_preview = int(sql("SELECT count(*) FROM gg_audit_logs WHERE entity_type='PreviewToken' AND action='CREATE'"))
report("AUDITS failed logins + preview issuance (steps 0.5/0.1)",
       audit_failed == 3 and audit_preview >= 1,
       f"expected exactly 3 new failed-login audit rows and >=1 PreviewToken CREATE; actual +{audit_failed} / {audit_preview}")

# ---- 4.3 session revalidation + change password --------------------------------
demo = client(); login(demo, "demo@getgrowly.local", "GrowlyDemo@123")
demo_user = sql("SELECT id FROM gg_users WHERE email='demo@getgrowly.local'")
st, _ = req(op, "PATCH", f"{ADMIN}/users/{demo_user}/status", {"isActive": False})
st_dead, _ = req(demo, "GET", f"{ADMIN}/merchant")
req(op, "PATCH", f"{ADMIN}/users/{demo_user}/status", {"isActive": True})
demo2 = client(); login(demo2, "demo@getgrowly.local", "GrowlyDemo@123")
st_cp, _ = req(demo2, "POST", f"{ADMIN}/auth/change-password",
               {"currentPassword": "GrowlyDemo@123", "newPassword": "GrowlyDemo@456"})
probe = client(); st_new, _ = login(probe, "demo@getgrowly.local", "GrowlyDemo@456")
probe2 = client(); st_old, _ = login(probe2, "demo@getgrowly.local", "GrowlyDemo@123")
demo3 = client(); login(demo3, "demo@getgrowly.local", "GrowlyDemo@456")
req(demo3, "POST", f"{ADMIN}/auth/change-password",
    {"currentPassword": "GrowlyDemo@456", "newPassword": "GrowlyDemo@123"})
probe3 = client(); st_back, _ = login(probe3, "demo@getgrowly.local", "GrowlyDemo@123")
report("SESSION revalidation + change-password (step 4.3)",
       st_dead == 401 and st_cp == 200 and st_new == 200 and st_old == 401 and st_back == 200,
       f"expected deactivated session 401; change 200; new pw 200; old pw 401; restored 200; "
       f"actual dead {st_dead}, change {st_cp}, new {st_new}, old {st_old}, restored {st_back}")

# ---- 0.5 login throttle ---------------------------------------------------------
import time as _t
throwaway = f"throttle-test-{int(_t.time())}@getgrowly.local"  # fresh bucket per run
codes = []
for i in range(11):
    c = client(); st, _ = login(c, throwaway, "WrongPass@1"); codes.append(st)
report("LOGIN throttle (step 0.5)", codes[-1] == 429 and all(c == 401 for c in codes[:-1]),
       f"expected 10x 401 then 429; actual {codes}")

print(f"\n== {sum(results)}/{len(results)} probes passed ==")
sys.exit(0 if all(results) else 1)
