#!/usr/bin/env bash
# Growly E2E teardown (plan step 7.1): deletes the fixture merchant and all
# its rows (FK cascades; audit actor/merchant links SetNull), and restores
# glow-grace to its seeded palette (rosewood) and active state.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB_URL="$(grep -E '^DATABASE_URL=' apps/admin/.env | head -1 | cut -d= -f2- | tr -d '"')"
[ -n "$DB_URL" ] || { echo "teardown: DATABASE_URL not found in apps/admin/.env" >&2; exit 1; }
psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
DELETE FROM gg_merchants WHERE slug = 'test-rose';
UPDATE gg_merchants SET theme_palette = 'rosewood', is_active = true WHERE slug = 'glow-grace';
SQL
echo "teardown: test-rose removed; glow-grace restored (rosewood, active)"
