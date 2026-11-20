import { SignJWT, jwtVerify } from "jose";
import { APP_CONFIG } from "@/config";
import { env } from "@/lib/env";
import { isSuperAdmin, ownMerchantId } from "@/lib/auth";
import { auditService } from "./audit.service";
import { TOKEN_KIND, PALETTES, FONT_PAIRS, HERO_STYLES, TEMPLATES } from "@/config";
import type { ActorContext } from "@/types";
import type { PreviewOverrides } from "@growly/shared";

const secret = new TextEncoder().encode(env.JWT_SECRET);

/**
 * Draft preview: admin asks for a short-lived signed token carrying the
 * merchant id + unsaved theme/template overrides. apps/web passes the token
 * to GET /public/sites/:slug/schema?preview=<token>; the backend verifies
 * it and composes the schema with overrides applied. Nothing is persisted.
 */
export class PreviewService {
  async issueToken(actor: ActorContext, merchantId: string | undefined, overrides: PreviewOverrides): Promise<string> {
    // Preview overrides are presets too (plan step 4.1): unknown keys are
    // rejected before anything is signed.
    if (overrides.templateId !== undefined && !TEMPLATES.some((t) => t.key === overrides.templateId)) {
      throw new Error(`VALIDATION: unknown templateId "${overrides.templateId}"`);
    }
    if (overrides.paletteId !== undefined && !PALETTES.some((p) => p.key === overrides.paletteId)) {
      throw new Error(`VALIDATION: unknown paletteId "${overrides.paletteId}"`);
    }
    if (overrides.fontPairId !== undefined && !FONT_PAIRS.some((f) => f.key === overrides.fontPairId)) {
      throw new Error(`VALIDATION: unknown fontPairId "${overrides.fontPairId}"`);
    }
    if (overrides.heroStyle !== undefined && !HERO_STYLES.some((h) => h.key === overrides.heroStyle)) {
      throw new Error(`VALIDATION: unknown heroStyle "${overrides.heroStyle}"`);
    }
    const mid = isSuperAdmin(actor) ? merchantId : ownMerchantId(actor);
    if (!mid) throw new Error("MERCHANT_SCOPE_REQUIRED");
    // Preview-token issuance is audited (plan step 0.5): a preview token can
    // render a merchant's draft, so minting one is a security-relevant event.
    await auditService.log(actor, {
      merchantId: mid, entityType: "PreviewToken", entityId: null, action: "CREATE",
      newValues: { merchantId: mid, overrides },
    });
    return new SignJWT({ kind: TOKEN_KIND.PREVIEW, merchantId: mid, overrides })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(actor.userId)
      .setIssuedAt()
      .setExpirationTime(`${APP_CONFIG.previewTokenTtlSeconds}s`)
      .sign(secret);
  }

  async verifyToken(token: string, slug: string): Promise<PreviewOverrides | null> {
    try {
      const { payload } = await jwtVerify(token, secret);
      if (payload.kind !== TOKEN_KIND.PREVIEW) return null;
      const merchant = await (await import("../repositories")).repositories.merchants.findById(String(payload.merchantId));
      if (!merchant || merchant.slug !== slug) return null;
      return (payload.overrides as PreviewOverrides) ?? {};
    } catch {
      return null;
    }
  }

  previewUrl(slug: string, token: string): string {
    return `${env.WEB_APP_URL}/site/${slug}?preview=${encodeURIComponent(token)}`;
  }
}

export const previewService = new PreviewService();
