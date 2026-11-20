import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { APP_CONFIG, ROLES, TOKEN_KIND } from "@/config";
import { env } from "./env";
import type { ActorContext } from "@/types";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export interface SessionClaims {
  userId: string;
  email: string;
  role: ActorContext["role"];
  merchantId: string | null;
  permissions: string[];
}

export async function signSession(claims: SessionClaims): Promise<string> {
  return new SignJWT({ kind: TOKEN_KIND.SESSION, role: claims.role, merchantId: claims.merchantId, permissions: claims.permissions, email: claims.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.userId)
    .setIssuedAt()
    .setExpirationTime(`${APP_CONFIG.sessionTtlSeconds}s`)
    .sign(secret);
}

export async function verifySession(token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return null;
    // Token-kind separation (plan step 0.1): a preview token must never be
    // accepted as a session. Tokens minted before kinds existed carry no
    // claim and stay valid; any present-but-wrong kind is rejected.
    if (payload.kind !== undefined && payload.kind !== TOKEN_KIND.SESSION) return null;
    return {
      userId: payload.sub,
      email: String(payload.email ?? ""),
      role: payload.role as SessionClaims["role"],
      merchantId: (payload.merchantId as string | null) ?? null,
      permissions: (payload.permissions as string[]) ?? [],
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(APP_CONFIG.sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    // Secure cookies need HTTPS — except localhost dev, where the flag
    // would make standards-compliant clients drop the cookie entirely.
    secure: env.NODE_ENV === "production" && env.APP_BASE_DOMAIN !== "localhost",
    path: "/",
    maxAge: APP_CONFIG.sessionTtlSeconds,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(APP_CONFIG.sessionCookieName);
}

/** Resolve the current actor from the session cookie. Returns null when
 *  unauthenticated. Request metadata is attached for audit logging.
 *
 *  Session revalidation (plan step 4.3): a valid token is not enough — the
 *  account must still exist and be active, and a merchant-role user's
 *  merchant must still be enabled. This is what makes deactivation take
 *  effect immediately instead of at token expiry (7 days). The actor is
 *  rebuilt from the database row, so role/merchant changes apply at once.
 *  Prisma is imported lazily so the edge middleware (which only uses
 *  verifySession) never pulls the database client into its bundle. */
export async function getActor(): Promise<ActorContext | null> {
  const store = await cookies();
  const token = store.get(APP_CONFIG.sessionCookieName)?.value;
  if (!token) return null;
  const claims = await verifySession(token);
  if (!claims) return null;
  const { prisma } = await import("./prisma");
  const user = await prisma.user.findUnique({ where: { id: claims.userId } });
  if (!user || !user.isActive) return null;
  if (user.role !== ROLES.SUPER_ADMIN) {
    if (!user.merchantId) return null;
    const merchant = await prisma.merchant.findUnique({
      where: { id: user.merchantId },
      select: { isActive: true },
    });
    if (!merchant || !merchant.isActive) return null;
  }
  const hdrs = await headers();
  return {
    userId: user.id,
    email: user.email,
    role: user.role,
    merchantId: user.merchantId,
    permissions: user.permissions,
    ipAddress: hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: hdrs.get("user-agent"),
  };
}

export function isSuperAdmin(actor: ActorContext): boolean {
  return actor.role === ROLES.SUPER_ADMIN;
}

/** The merchant a non-super actor is locked to. Throws for super admins,
 *  who must name a merchant explicitly in service calls. */
export function ownMerchantId(actor: ActorContext): string {
  if (isSuperAdmin(actor) || !actor.merchantId) {
    throw new Error("MERCHANT_SCOPE_REQUIRED");
  }
  return actor.merchantId;
}
