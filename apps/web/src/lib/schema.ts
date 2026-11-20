import { cache } from "react";
import { SCHEMA_VERSION, type SiteSchemaDocument } from "@growly/shared";
import { env } from "./env";

/**
 * Last-known-good schemas, so a merchant site stays up (stale) if the API
 * briefly goes away (CUJ 5). Cache discipline (plan step 2.3):
 * - bounded: max 500 entries, oldest evicted;
 * - entries older than 24h are dropped on read;
 * - a 410 SITE_GONE from the API is a tombstone, not a transient failure:
 *   the cached entry is deleted and the site renders unavailable;
 * - network errors, timeouts (3s) and 5xx fall back to last known good;
 * - a document with a higher schemaVersion than this build understands is
 *   treated as a failed fetch (plan step 2.2) — never blind-rendered.
 */
const MAX_ENTRIES = 500;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 3000;
/** Freshness window: within 60s the cached document is served without a
 *  fetch; past it, every render re-checks with the API. The window lives
 *  HERE, not in Next's fetch cache, on purpose: Next's Data Cache retains
 *  the stale entry when a revalidation returns a non-200 status, which
 *  would swallow the 410 SITE_GONE tombstone and keep a disabled
 *  merchant's site up forever (found in E2E check E8, fixed in step 2.3). */
const FRESH_MS = 60 * 1000;

const lastKnown = new Map<string, { doc: SiteSchemaDocument; cachedAt: number }>();

function getCached(slug: string): SiteSchemaDocument | null {
  const entry = lastKnown.get(slug);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > MAX_AGE_MS) {
    lastKnown.delete(slug);
    return null;
  }
  return entry.doc;
}

function setCached(slug: string, doc: SiteSchemaDocument): void {
  lastKnown.delete(slug);
  lastKnown.set(slug, { doc, cachedAt: Date.now() });
  while (lastKnown.size > MAX_ENTRIES) {
    const oldest = lastKnown.keys().next().value;
    if (oldest === undefined) break;
    lastKnown.delete(oldest);
  }
}

async function fetchSiteSchemaUncached(slug: string, previewToken?: string): Promise<SiteSchemaDocument | null> {
  // Freshness window (see FRESH_MS): serve the in-memory copy without a
  // fetch while it is fresh. Preview fetches always go to the API.
  if (!previewToken) {
    const entry = lastKnown.get(slug);
    if (entry && Date.now() - entry.cachedAt <= FRESH_MS && entry.doc.schemaVersion <= SCHEMA_VERSION) {
      return entry.doc;
    }
  }
  const url = `${env.apiBaseUrl}/api/v1/public/sites/${encodeURIComponent(slug)}/schema` +
    (previewToken ? `?preview=${encodeURIComponent(previewToken)}` : "");
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.status === 410) {
      // Tombstone: the merchant is gone/disabled. Never serve stale for it.
      lastKnown.delete(slug);
      return null;
    }
    if (!res.ok) return previewToken ? null : getCached(slug);
    const body = await res.json();
    const doc = body.data as SiteSchemaDocument;
    if (!doc || typeof doc.schemaVersion !== "number") {
      return previewToken ? null : getCached(slug);
    }
    if (doc.schemaVersion > SCHEMA_VERSION) {
      // Newer contract than this build understands: treat as failed fetch.
      return previewToken ? null : getCached(slug);
    }
    if (!previewToken) setCached(slug, doc);
    return doc;
  } catch {
    return previewToken ? null : getCached(slug);
  }
}

/** Deduped per request (plan step 2.3): generateMetadata and the page
 *  component share one fetch instead of fetching the schema twice. */
export const fetchSiteSchema = cache(fetchSiteSchemaUncached);
