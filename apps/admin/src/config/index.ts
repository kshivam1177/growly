/**
 * Admin-app config. Shared constants (roles, sections, statuses, templates)
 * live in @growly/shared and are re-exported here for convenience; only
 * admin/backend-specific constants are defined in this file.
 */
export * from "@growly/shared";

export const APP_CONFIG = {
  name: "Growly",
  tagline: "Your brand. Your website. Your customers.",
  sessionCookieName: "growly_session",
  sessionTtlSeconds: 60 * 60 * 24 * 7, // 7 days
  apiBasePath: "/api/v1",
  defaultTemplateId: "parlour-classic",
  leadSourceWebsite: "website",
  previewTokenTtlSeconds: 60 * 15, // 15 minutes
} as const;
