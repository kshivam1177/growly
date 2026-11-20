import bcrypt from "bcryptjs";
import { repositories, withTransaction } from "../repositories";
import { publicRepository } from "../repositories/public.repository";
import { auditService } from "./audit.service";
import { assertAllowedImageHost } from "./catalogue.service";
import { isSuperAdmin, ownMerchantId } from "@/lib/auth";
import { DEFAULT_SECTIONS, RESERVED_SLUGS, PALETTES, FONT_PAIRS, HERO_STYLES, TEMPLATES, SECTION_DEFINITIONS } from "@/config";
import type { ActorContext } from "@/types";

const MERCHANT_EDITABLE_FIELDS = [
  "name", "tagline", "about", "logoUrl", "heroImageUrl", "address", "city", "phone", "email",
  "whatsappNumber", "googleMapsUrl", "timingsText", "telegramChatId", "telegramEnabled",
  "emailNotifyEnabled", "emailBaseUrl", "emailAccessToken", "emailSenderConfigId",
  "templateId", "themePalette", "fontPair", "heroStyle", "animationsEnabled", "sections",
] as const;

export class MerchantService {
  /** Public, read-only view of a merchant site (no auth). Uses the dedicated
   *  public repository (plan step 1.1) — no fabricated actor. */
  async getPublicSiteBySlug(slug: string) {
    const merchant = await publicRepository.findMerchantBySlug(slug);
    if (!merchant || !merchant.isActive) return null;
    const [services, gallery, offers] = await Promise.all([
      publicRepository.listActiveServices(merchant.id),
      publicRepository.listGallery(merchant.id),
      publicRepository.listActiveOffers(merchant.id),
    ]);
    return { merchant, services, gallery, offers };
  }

  async listForAdmin(actor: ActorContext, opts?: { page?: number; pageSize?: number }) {
    if (!isSuperAdmin(actor)) throw new Error("FORBIDDEN");
    return repositories.merchants.listAll(opts);
  }

  /** Merchant admin reads own merchant; super admin reads any by id. */
  async getForAdmin(actor: ActorContext, merchantId?: string) {
    const id = isSuperAdmin(actor) ? merchantId : ownMerchantId(actor);
    if (!id) throw new Error("MERCHANT_SCOPE_REQUIRED");
    const merchant = await repositories.merchants.findById(id);
    if (!merchant) throw new Error("NOT_FOUND");
    return merchant;
  }

  async update(actor: ActorContext, body: Record<string, unknown>, merchantId?: string) {
    const id = isSuperAdmin(actor) ? merchantId : ownMerchantId(actor);
    if (!id) throw new Error("MERCHANT_SCOPE_REQUIRED");
    const before = await repositories.merchants.findById(id);
    if (!before) throw new Error("NOT_FOUND");
    // Image-host rule (plan step 2.5) for merchant logo/hero images.
    if (typeof body.logoUrl === "string" && body.logoUrl) assertAllowedImageHost(body.logoUrl, "logoUrl");
    if (typeof body.heroImageUrl === "string" && body.heroImageUrl) assertAllowedImageHost(body.heroImageUrl, "heroImageUrl");
    const data: Record<string, unknown> = {};
    for (const field of MERCHANT_EDITABLE_FIELDS) {
      if (field in body) data[field] = body[field];
    }
    validateMerchantPresets(data);
    const updated = await repositories.merchants.update(id, data as never);
    await auditService.log(actor, {
      merchantId: id, entityType: "Merchant", entityId: id, action: "UPDATE",
      oldValues: pick(before, Object.keys(data)), newValues: data,
    });
    return updated;
  }

  /** Super admin only: create merchant + its first vendor admin account. */
  async createWithAdmin(actor: ActorContext, body: {
    name: string; slug: string; adminEmail: string; adminPassword: string; adminName?: string; city?: string; phone?: string;
  }) {
    if (!isSuperAdmin(actor)) throw new Error("FORBIDDEN");
    // Defence in depth (plan step 0.4): the controller validates too.
    if ((RESERVED_SLUGS as readonly string[]).includes(body.slug)) throw new Error("RESERVED_SLUG");
    const passwordHash = await bcrypt.hash(body.adminPassword, 10);
    // Merchant + first admin + audit row commit or roll back together
    // (plan step 1.4): a duplicate admin email leaves no orphan merchant.
    try {
      return await withTransaction(async (tx) => {
        const merchant = await repositories.merchants.create({
          name: body.name, slug: body.slug, city: body.city ?? null, phone: body.phone ?? null,
          sections: DEFAULT_SECTIONS as never,
        }, tx);
        const admin = await repositories.users.create({
          email: body.adminEmail.toLowerCase().trim(), name: body.adminName ?? null,
          passwordHash, role: "MERCHANT_ADMIN", merchantId: merchant.id, permissions: [],
        }, tx);
        await auditService.log(actor, {
          merchantId: merchant.id, entityType: "Merchant", entityId: merchant.id, action: "CREATE",
          newValues: { name: merchant.name, slug: merchant.slug, adminEmail: admin.email },
        }, tx);
        return { merchant, admin: { id: admin.id, email: admin.email } };
      });
    } catch (err) {
      if (err instanceof Error && /Unique constraint/i.test(err.message)) {
        throw new Error("VALIDATION: a merchant with this slug, or a user with this admin email, already exists");
      }
      throw err;
    }
  }

  async setActive(actor: ActorContext, merchantId: string, isActive: boolean) {
    if (!isSuperAdmin(actor)) throw new Error("FORBIDDEN");
    const before = await repositories.merchants.findById(merchantId);
    if (!before) throw new Error("NOT_FOUND");
    const updated = await repositories.merchants.update(merchantId, { isActive });
    await auditService.log(actor, {
      merchantId, entityType: "Merchant", entityId: merchantId, action: "STATUS_CHANGE",
      oldValues: { isActive: before.isActive }, newValues: { isActive },
    });
    return updated;
  }
}

function pick(obj: unknown, keys: string[]) {
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = (obj as Record<string, unknown>)?.[k];
  return out;
}

export const merchantService = new MerchantService();

/** Safe-preset enforcement (plan step 4.1): theme/template/section values
 *  must be keys of the shared registries — anything else is a 422, never a
 *  silently-persisted broken preset. */
function validateMerchantPresets(data: Record<string, unknown>): void {
  if (data.templateId !== undefined && !TEMPLATES.some((t) => t.key === data.templateId)) {
    throw new Error(`VALIDATION: unknown templateId "${String(data.templateId)}"`);
  }
  if (data.themePalette !== undefined && !PALETTES.some((p) => p.key === data.themePalette)) {
    throw new Error(`VALIDATION: unknown themePalette "${String(data.themePalette)}"`);
  }
  if (data.fontPair !== undefined && !FONT_PAIRS.some((f) => f.key === data.fontPair)) {
    throw new Error(`VALIDATION: unknown fontPair "${String(data.fontPair)}"`);
  }
  if (data.heroStyle !== undefined && !HERO_STYLES.some((h) => h.key === data.heroStyle)) {
    throw new Error(`VALIDATION: unknown heroStyle "${String(data.heroStyle)}"`);
  }
  if (data.sections !== undefined) {
    const sections = data.sections;
    const valid = Array.isArray(sections) && sections.every(
      (s) => s && typeof s === "object"
        && SECTION_DEFINITIONS.some((d) => d.key === (s as { key?: unknown }).key)
        && typeof (s as { enabled?: unknown }).enabled === "boolean",
    );
    if (!valid) throw new Error("VALIDATION: sections must be an array of { key: <known section key>, enabled: boolean }");
  }
}
