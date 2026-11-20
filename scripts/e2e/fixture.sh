#!/usr/bin/env bash
# Growly E2E fixture (plan step 7.1): creates the second merchant `test-rose`
# (Rose Test Salon, palette sage, admin rose@getgrowly.local) with one service
# and one public lead, so cross-merchant and rendering checks have a target.
# Idempotent: re-running reuses what already exists.
# Prints: merchant_id, service_id, lead_id (one per line, key=value).
set -euo pipefail
ADMIN="${ADMIN_URL:-http://localhost:3000}"
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT

curl -s -c "$JAR" -X POST "$ADMIN/api/v1/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"admin@getgrowly.local","password":"GrowlyAdmin@123"}' > /dev/null

RESP="$(curl -s -b "$JAR" -X POST "$ADMIN/api/v1/merchants" -H 'Content-Type: application/json' \
  -d '{"name":"Rose Test Salon","slug":"test-rose","adminEmail":"rose@getgrowly.local","adminPassword":"GrowlyRose@123","adminName":"Rose Owner","city":"Pune","phone":"+91 98220 99999"}')"
MID="$(echo "$RESP" | jq -r '.data.merchant.id // empty')"
if [ -z "$MID" ]; then
  MID="$(curl -s -b "$JAR" "$ADMIN/api/v1/merchants?pageSize=200" | jq -r '.data.items[] | select(.slug=="test-rose") | .id')"
fi
[ -n "$MID" ] || { echo "fixture: could not create/find test-rose" >&2; exit 1; }

# Palette sage (distinct from glow-grace's rosewood).
curl -s -b "$JAR" -X PATCH "$ADMIN/api/v1/merchant?merchantId=$MID" -H 'Content-Type: application/json' \
  -d '{"themePalette":"sage"}' > /dev/null

SID="$(curl -s -b "$JAR" "$ADMIN/api/v1/services?merchantId=$MID" | jq -r '.data[0].id // empty')"
if [ -z "$SID" ]; then
  SID="$(curl -s -b "$JAR" -X POST "$ADMIN/api/v1/services?merchantId=$MID" -H 'Content-Type: application/json' \
    -d '{"name":"Rose Signature Facial","price":1299,"durationMins":60,"category":"Facial"}' | jq -r '.data.id')"
fi

LID="$(curl -s -b "$JAR" "$ADMIN/api/v1/leads?merchantId=$MID&pageSize=1" | jq -r '.data.items[0].id // empty')"
if [ -z "$LID" ]; then
  LID="$(curl -s -X POST "$ADMIN/api/v1/public/sites/test-rose/leads" -H 'Content-Type: application/json' \
    -d '{"name":"Rose Tester","phone":"+919999999998","message":"fixture lead"}' | jq -r '.data.id')"
fi

echo "merchant_id=$MID"
echo "service_id=$SID"
echo "lead_id=$LID"
