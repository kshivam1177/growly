import { repositories, type DbClient } from "../repositories";
import type { ActorContext } from "@/types";
import type { AuditAction } from "@/generated/prisma/client";

/**
 * AuditService — called from inside other services on every mutation
 * (never from route handlers). Keeps a who/what/old/new trail per merchant.
 *
 * Every row snapshots `actorEmail` (plan step 5.2) and the actor link is
 * SetNull, so the trail survives account removal.
 *
 * PUBLIC_ACTOR is the system identity for unauthenticated events (a public
 * lead submission): it is recorded with actorEmail "public" and a null
 * actorUserId — no user row is impersonated. Its role value is the platform
 * role because the column is non-nullable; the recorded identity is the
 * email snapshot.
 */
export const PUBLIC_ACTOR: ActorContext = {
  userId: "public", email: "public", role: "SUPER_ADMIN", merchantId: null, permissions: [],
};

export class AuditService {
  async log(
    actor: ActorContext,
    input: {
      merchantId: string | null;
      entityType: string;
      entityId?: string | null;
      action: AuditAction;
      oldValues?: unknown;
      newValues?: unknown;
    },
    db?: DbClient,
  ): Promise<void> {
    try {
      await repositories.audit.create({
        merchantId: input.merchantId,
        actorUserId: actor.userId === PUBLIC_ACTOR.userId ? null : actor.userId,
        actorEmail: actor.email || null,
        actorRole: actor.role,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        action: input.action,
        oldValues: (input.oldValues ?? undefined) as never,
        newValues: (input.newValues ?? undefined) as never,
        ipAddress: actor.ipAddress ?? null,
        userAgent: actor.userAgent ?? null,
      }, db);
    } catch (err) {
      // Auditing must never break the primary mutation.
      console.error("Audit log failed", err);
    }
  }

  /** Scoped audit read (plan step 1.3 — controllers go through this service,
   *  never the repository). Semantics: super admin may filter by merchant,
   *  merchant admin is pinned to their own merchant; newest first, max 200. */
  list(actor: ActorContext, merchantId?: string, opts?: { page?: number; pageSize?: number }) {
    return repositories.audit.list(actor, merchantId, opts);
  }
}

export const auditService = new AuditService();
