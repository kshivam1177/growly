#!/usr/bin/env python3
"""Growly E14 — email notification channel checks.

Runs against the production-mode admin app (http://localhost:3000) and a
throwaway mock email service on http://localhost:4010 that records every
request (headers + JSON body) to /tmp/email_mock.log and returns 200.

  E14a platform config used when the merchant has none of its own
  E14b merchant's own config overrides the platform config
  E14c emailNotifyEnabled=false -> SKIPPED, mock receives nothing
  E14d email service down -> FAILED row, lead POST still 201, telegram
       row for the same lead unaffected

Restores glow-grace + platform email settings at the end. Exit 0 iff all
four pass. NOTE: the lead rate limiter is in-memory (10/10 min per
IP+slug) — restart the admin app before running if other suites have
been posting leads.
"""
import http.cookiejar
import json
import os
import signal
import subprocess
import sys
import time
import urllib.request
import urllib.error

ADMIN = "http://localhost:3000"
MOCK_PORT = 4010
MOCK_URL = f"http://localhost:{MOCK_PORT}/send"
MOCK_LOG = "/tmp/email_mock.log"

results = []


def record(cid, name, ok, expected, actual):
    results.append(ok)
    print(f"[{'PASS' if ok else 'FAIL'}] {cid} {name}\n  expected: {expected}\n  actual:   {actual}", flush=True)


def client():
    cj = http.cookiejar.CookieJar()
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))


def req(opener, method, url, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    if data:
        r.add_header("Content-Type", "application/json")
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


def mock_records():
    if not os.path.exists(MOCK_LOG):
        return []
    out = []
    for line in open(MOCK_LOG):
        line = line.strip()
        if line:
            out.append(json.loads(line))
    return out


def wait_mock_count(n, timeout=12):
    deadline = time.time() + timeout
    while time.time() < deadline:
        recs = mock_records()
        if len(recs) >= n:
            return recs
        time.sleep(0.4)
    return mock_records()


def wait_notif_row(opener, merchant_id, lead_id, channel, timeout=12):
    deadline = time.time() + timeout
    while time.time() < deadline:
        st, notifs = req(opener, "GET", f"{ADMIN}/api/v1/notifications?merchantId={merchant_id}")
        for row in notifs.get("data", []):
            if row.get("leadId") == lead_id and row.get("channel") == channel:
                return row
        time.sleep(0.4)
    return None


def post_lead(anon, name):
    st, resp = req(anon, "POST", f"{ADMIN}/api/v1/public/sites/glow-grace/leads",
                   {"name": name, "phone": "+919999999996", "message": "E14 email check"})
    lead_id = (resp.get("data") or {}).get("id") if isinstance(resp, dict) else None
    return st, lead_id


MOCK_SRC = r"""
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

LOG = "/tmp/email_mock.log"

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n).decode()
        try:
            body = json.loads(raw)
        except Exception:
            body = {"_raw": raw}
        with open(LOG, "a") as f:
            f.write(json.dumps({"path": self.path,
                                "authorization": self.headers.get("Authorization"),
                                "contentType": self.headers.get("Content-Type"),
                                "body": body}) + "\n")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(b'{"ok":true}')
    def log_message(self, *a):
        pass

HTTPServer(("127.0.0.1", %d), H).serve_forever()
""" % MOCK_PORT


def main():
    if os.path.exists(MOCK_LOG):
        os.remove(MOCK_LOG)
    mock = subprocess.Popen([sys.executable, "-c", MOCK_SRC],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                            start_new_session=True)
    try:
        # wait for the mock to accept connections
        for _ in range(30):
            try:
                urllib.request.urlopen(f"http://localhost:{MOCK_PORT}/", timeout=1)
                break
            except urllib.error.HTTPError:
                break
            except Exception:
                time.sleep(0.3)

        sup = client()
        st, _ = req(sup, "POST", f"{ADMIN}/api/v1/auth/login",
                    {"email": "admin@getgrowly.local", "password": "GrowlyAdmin@123"})
        assert st == 200, f"super admin login failed: {st}"
        st, merchants = req(sup, "GET", f"{ADMIN}/api/v1/merchants?pageSize=200")
        glow = next(m for m in merchants["data"]["items"] if m["slug"] == "glow-grace")
        gid = glow["id"]
        anon = client()

        def set_platform(key, value):
            return req(sup, "PATCH", f"{ADMIN}/api/v1/platform-settings", {"key": key, "value": value})

        def set_merchant(patch):
            return req(sup, "PATCH", f"{ADMIN}/api/v1/merchant?merchantId={gid}", patch)

        # ---------- E14a: platform config ----------
        set_platform("emailBaseUrl", MOCK_URL)
        set_platform("emailInternalAccessToken", "test-token")
        set_platform("emailSenderConfigId", "plat-1")
        st_m, _ = set_merchant({"emailNotifyEnabled": True,
                                "emailBaseUrl": None, "emailAccessToken": None, "emailSenderConfigId": None})
        st_lead, lead_a = post_lead(anon, "E14 Platform")
        recs = wait_mock_count(1)
        rec = recs[0] if recs else {}
        row = wait_notif_row(sup, gid, lead_a, "email") if lead_a else None
        ok = (st_lead == 201 and rec.get("authorization") == "Bearer test-token"
              and (rec.get("body") or {}).get("senderConfigId") == "plat-1"
              and (rec.get("body") or {}).get("to") == "hello@glowgrace.example"
              and row is not None and row["status"] == "SENT")
        record("E14a", "Platform email config used (merchant has none)",
               bool(ok),
               "mock POST Authorization 'Bearer test-token', body senderConfigId 'plat-1', to hello@glowgrace.example; email log SENT",
               f"lead {st_lead} ({lead_a}); mock auth {rec.get('authorization')!r}; "
               f"senderConfigId {(rec.get('body') or {}).get('senderConfigId')!r}; to {(rec.get('body') or {}).get('to')!r}; "
               f"log {row['status'] if row else None}")

        # ---------- E14b: merchant override ----------
        st_m, _ = set_merchant({"emailBaseUrl": MOCK_URL, "emailAccessToken": "merch-token",
                                "emailSenderConfigId": "merch-9"})
        st_lead, lead_b = post_lead(anon, "E14 Merchant")
        recs = wait_mock_count(2)
        rec = recs[1] if len(recs) >= 2 else {}
        row = wait_notif_row(sup, gid, lead_b, "email") if lead_b else None
        ok = (st_lead == 201 and rec.get("authorization") == "Bearer merch-token"
              and (rec.get("body") or {}).get("senderConfigId") == "merch-9"
              and row is not None and row["status"] == "SENT")
        record("E14b", "Merchant's own email config overrides platform",
               bool(ok),
               "mock POST Authorization 'Bearer merch-token', body senderConfigId 'merch-9'; email log SENT",
               f"lead {st_lead} ({lead_b}); mock auth {rec.get('authorization')!r}; "
               f"senderConfigId {(rec.get('body') or {}).get('senderConfigId')!r}; log {row['status'] if row else None}")

        # ---------- E14c: disabled -> SKIPPED, nothing sent ----------
        set_merchant({"emailNotifyEnabled": False})
        before = len(mock_records())
        st_lead, lead_c = post_lead(anon, "E14 Disabled")
        row = wait_notif_row(sup, gid, lead_c, "email") if lead_c else None
        time.sleep(1.0)
        after = len(mock_records())
        ok = (st_lead == 201 and row is not None and row["status"] == "SKIPPED"
              and "disabled" in (row.get("detail") or "") and after == before)
        record("E14c", "Email disabled -> SKIPPED, mock receives nothing",
               bool(ok),
               "email log SKIPPED (detail contains 'disabled'); mock request count unchanged",
               f"lead {st_lead}; log {row['status'] if row else None} ({row.get('detail') if row else ''}); mock {before} -> {after}")

        # ---------- E14d: service down -> FAILED, lead still 201 ----------
        mock.terminate()
        try:
            mock.wait(timeout=5)
        except Exception:
            mock.kill()
        set_merchant({"emailNotifyEnabled": True})
        st_lead, lead_d = post_lead(anon, "E14 Down")
        row = wait_notif_row(sup, gid, lead_d, "email") if lead_d else None
        tg_row = wait_notif_row(sup, gid, lead_d, "telegram") if lead_d else None
        ok = (st_lead == 201 and row is not None and row["status"] == "FAILED"
              and tg_row is not None and tg_row["status"] == "SKIPPED")
        record("E14d", "Email service down -> FAILED, lead unaffected, telegram row unaffected",
               bool(ok),
               "lead POST 201; email log FAILED; telegram log row present (SKIPPED)",
               f"lead {st_lead}; email log {row['status'] if row else None} ({row.get('detail') if row else ''}); "
               f"telegram log {tg_row['status'] if tg_row else None}")

        # ---------- restore ----------
        set_merchant({"emailNotifyEnabled": False, "emailBaseUrl": None,
                      "emailAccessToken": None, "emailSenderConfigId": None})
        set_platform("emailBaseUrl", "")
        set_platform("emailInternalAccessToken", "")
        set_platform("emailSenderConfigId", "")
        print("restored: glow-grace email disabled + merchant email config cleared; platform email settings back to ''")
    finally:
        if mock.poll() is None:
            mock.terminate()

    failed = results.count(False)
    print(f"\n== {len(results) - failed}/{len(results)} E14 checks passed ==")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
