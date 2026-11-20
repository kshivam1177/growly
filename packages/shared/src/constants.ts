/** Shared constants — single source of truth for both apps. */
export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  MERCHANT_ADMIN: "MERCHANT_ADMIN",
  MERCHANT_STAFF: "MERCHANT_STAFF",
} as const;

export const PERMISSIONS = [
  "content:edit",
  "services:manage",
  "gallery:manage",
  "offers:manage",
  "leads:view",
  "leads:reply",
  "settings:manage",
] as const;

export const LEAD_STATUSES = ["NEW", "CONTACTED", "BOOKED", "DONE", "LOST"] as const;
export type LeadStatusKey = (typeof LEAD_STATUSES)[number];

export const AUDIT_ACTIONS = ["CREATE", "UPDATE", "DELETE", "LOGIN", "STATUS_CHANGE"] as const;

export const NOTIFICATION_CHANNELS = {
  TELEGRAM: "telegram",
  EMAIL: "email",
  WHATSAPP: "whatsapp", // phase 1.5 — reserved key, no channel implemented yet
} as const;

export interface SectionDefinition {
  key: string;
  label: string;
  locked?: boolean;
}

/** Sections a merchant can toggle/reorder in admin. These map to schema
 *  section types when the backend composes a site schema (visit → contact
 *  + leadForm). See packages/shared/src/schema.ts. */
export const SECTION_DEFINITIONS: SectionDefinition[] = [
  { key: "hero", label: "Hero", locked: true },
  { key: "offers", label: "Offers" },
  { key: "about", label: "About" },
  { key: "services", label: "Services & Prices" },
  { key: "gallery", label: "Gallery" },
  { key: "visit", label: "Timings, Location & Contact", locked: true },
];

export const DEFAULT_SECTIONS = SECTION_DEFINITIONS.map((s) => ({ key: s.key, enabled: true }));

/** JWT `kind` claim values — sessions and preview tokens share one secret,
 *  so the kind claim is what keeps them non-interchangeable (plan step 0.1). */
export const TOKEN_KIND = {
  SESSION: "session",
  PREVIEW: "preview",
} as const;

/** Slugs that may never be issued to a merchant (plan step 0.4): they would
 *  collide with platform subdomains / routes. */
export const RESERVED_SLUGS = [
  "admin", "www", "api", "app", "support", "mail", "getgrowly", "growly",
] as const;

/** Image hosts the public renderer is allowed to load (mirrors
 *  apps/web/next.config.ts remotePatterns). Enforced server-side on write
 *  (plan step 2.5). */
export const ALLOWED_IMAGE_HOSTS = ["images.unsplash.com"] as const;

export const TEMPLATES = [
  { key: "parlour-classic", label: "Parlour Classic", description: "Editorial single-page template for beauty parlours." },
] as const;
