import bcrypt from "bcryptjs";
import { repositories } from "../repositories";
import { auditService } from "./audit.service";
import { signSession } from "@/lib/auth";
import type { ActorContext } from "@/types";

/**
 * Login throttling (plan step 0.5): in-memory failure counter per
 * (email, IP) — max 10 failures in a 15-minute window, then RATE_LIMITED
 * (HTTP 429) until the window slides past. A successful login clears the
 * counter. In-memory is acceptable at MVP scale (single admin instance);
 * the counter is a brake on credential stuffing, not a security boundary.
 */
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const FAILURE_MAX = 10;
const failures = new Map<string, { count: number; windowStart: number }>();

function failureKey(email: string, ip: string | null | undefined): string {
  return `${email}|${ip ?? ""}`;
}
function isThrottled(key: string): boolean {
  const rec = failures.get(key);
  if (!rec) return false;
  if (Date.now() - rec.windowStart > FAILURE_WINDOW_MS) {
    failures.delete(key);
    return false;
  }
  return rec.count >= FAILURE_MAX;
}
function recordFailure(key: string): void {
  const now = Date.now();
  const rec = failures.get(key);
  if (!rec || now - rec.windowStart > FAILURE_WINDOW_MS) {
    failures.set(key, { count: 1, windowStart: now });
  } else {
    rec.count += 1;
  }
}

export class AuthService {
  async login(email: string, password: string, meta: { ipAddress?: string | null; userAgent?: string | null }) {
    const normalizedEmail = email.toLowerCase().trim();
    const key = failureKey(normalizedEmail, meta.ipAddress);
    if (isThrottled(key)) throw new Error("RATE_LIMITED");

    const user = await repositories.users.findByEmail(normalizedEmail);
    const ok = user && user.isActive ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !ok) {
      recordFailure(key);
      // Failed logins are audited when the account exists (the audit row
      // needs a real actor). No password material is ever recorded.
      if (user) {
        const actor: ActorContext = {
          userId: user.id, email: user.email, role: user.role,
          merchantId: user.merchantId, permissions: user.permissions,
          ipAddress: meta.ipAddress, userAgent: meta.userAgent,
        };
        await auditService.log(actor, {
          merchantId: user.merchantId, entityType: "User", entityId: user.id,
          action: "LOGIN", newValues: { email: normalizedEmail, result: "failure" },
        });
      }
      return null;
    }

    failures.delete(key);
    const actor: ActorContext = {
      userId: user.id, email: user.email, role: user.role,
      merchantId: user.merchantId, permissions: user.permissions,
      ipAddress: meta.ipAddress, userAgent: meta.userAgent,
    };
    await auditService.log(actor, {
      merchantId: user.merchantId, entityType: "User", entityId: user.id,
      action: "LOGIN", newValues: { email: user.email, role: user.role },
    });
    const token = await signSession(actor);
    return {
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role, merchantId: user.merchantId, permissions: user.permissions },
    };
  }

  /** Change own password (plan step 4.3). Audited without password material. */
  async changePassword(actor: ActorContext, currentPassword: string, newPassword: string) {
    const user = await repositories.users.findById(actor.userId);
    if (!user) throw new Error("NOT_FOUND");
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new Error("VALIDATION: current password is incorrect");
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await repositories.users.update(user.id, { passwordHash });
    await auditService.log(actor, {
      merchantId: user.merchantId, entityType: "User", entityId: user.id,
      action: "UPDATE", newValues: { passwordChanged: true },
    });
    return { ok: true };
  }

  /** Super admin activates/deactivates a user account (plan step 4.3).
   *  Deactivation is effective on the target's very next request because
   *  getActor revalidates against the database. Audited. */
  async setUserStatus(actor: ActorContext, userId: string, isActive: boolean) {
    if (actor.role !== "SUPER_ADMIN") throw new Error("FORBIDDEN");
    const user = await repositories.users.findById(userId);
    if (!user) throw new Error("NOT_FOUND");
    const updated = await repositories.users.update(userId, { isActive });
    await auditService.log(actor, {
      merchantId: user.merchantId, entityType: "User", entityId: userId,
      action: "STATUS_CHANGE",
      oldValues: { isActive: user.isActive }, newValues: { isActive },
    });
    return { id: updated.id, email: updated.email, isActive: updated.isActive };
  }
}

export const authService = new AuthService();
