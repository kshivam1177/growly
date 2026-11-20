import { z } from "zod";

/**
 * The ONLY place process.env is read in this codebase (see AGENTS.md).
 * Env holds infrastructure + secrets only. Business configuration lives in
 * the database (platform_settings / merchant columns), never here.
 */
/** Development-only fallback. Production boot refuses this value (plan step 0.2). */
export const DEV_DEFAULT_JWT_SECRET = "growly-local-dev-secret-change-me-please";

const EnvSchema = z.object({
  // Pooled connection — used by the running app (Prisma client adapter).
  DATABASE_URL: z.string().min(1),
  // Direct connection — used for migrations (prisma.config.ts prefers it).
  // On Supabase/Neon these are two different URLs; locally they can be equal.
  DIRECT_URL: z.string().optional().default(""),
  JWT_SECRET: z.string().min(16).default(DEV_DEFAULT_JWT_SECRET),
  TELEGRAM_BOT_TOKEN: z.string().optional().default(""),
  // Root domain merchant subdomains hang off, e.g. "getgrowly.in".
  // Locally, subdomains look like glow-grace.localhost.
  APP_BASE_DOMAIN: z.string().default("localhost"),
  // apps/web base URL — used for admin iframe preview links + CORS.
  WEB_APP_URL: z.string().default("http://localhost:3001"),
  // APP_PORT was removed (plan step 6.3): no script ever read it — the
  // admin app serves on the Next.js default port 3000.
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
}

if (
  parsed.data.NODE_ENV === "production" &&
  (parsed.data.JWT_SECRET === DEV_DEFAULT_JWT_SECRET || parsed.data.JWT_SECRET.length < 32)
) {
  throw new Error(
    "JWT_SECRET is not safe for production: it is the built-in development default or under 32 characters. " +
    "Fix: set JWT_SECRET in apps/admin/.env to a random string of at least 32 characters and restart.",
  );
}

export const env = parsed.data;
export type Env = typeof env;
