import { prisma } from "@/lib/prisma";
import { isSuperAdmin } from "@/lib/auth";
import type { ActorContext } from "@/types";

/**
 * Merchant-scoped base repository. ALL Prisma access lives in repositories.
 * Scoping rule (AGENTS.md): a non-super actor can only ever touch rows where
 * merchant_id = actor.merchantId (from the JWT). Client-supplied merchant
 * ids are never read. Super admins pass an explicit merchantId to services.
 */
export abstract class MerchantScopedRepository {
  protected db = prisma;

  /** Where-fragment that pins a query to the actor's merchant scope. */
  protected scopeWhere(actor: ActorContext, explicitMerchantId?: string): { merchantId: string } {
    if (isSuperAdmin(actor)) {
      if (!explicitMerchantId) throw new Error("MERCHANT_SCOPE_REQUIRED");
      return { merchantId: explicitMerchantId };
    }
    if (!actor.merchantId) throw new Error("MERCHANT_SCOPE_REQUIRED");
    return { merchantId: actor.merchantId };
  }

  /** Assert a loaded row belongs to the actor's scope (for id-based access).
   *  Cross-scope access is reported as NOT_FOUND (plan step 1.2): a foreign
   *  id must be indistinguishable from a nonexistent one. */
  protected assertInScope(actor: ActorContext, rowMerchantId: string): void {
    if (!isSuperAdmin(actor) && actor.merchantId !== rowMerchantId) {
      throw new Error("NOT_FOUND");
    }
  }
}
