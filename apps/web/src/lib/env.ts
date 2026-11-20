/**
 * apps/web env helper — the ONLY place process.env is read in this app.
 * Only infra wiring lives here (where the API is); all site content and
 * theme choices arrive in the schema document.
 */
export const env = {
  // Server-side API base (SSR fetches).
  apiBaseUrl: process.env.API_BASE_URL ?? "http://localhost:3000",
  // Browser-side API base (lead form posts). Falls back to apiBaseUrl value
  // exposed via NEXT_PUBLIC_API_BASE_URL at build time.
  publicApiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000",
  baseDomain: process.env.APP_BASE_DOMAIN ?? "localhost",
};
