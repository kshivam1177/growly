import { repositories } from "../repositories";
import { auditService } from "./audit.service";
import { isSuperAdmin, ownMerchantId } from "@/lib/auth";
import { ALLOWED_IMAGE_HOSTS } from "@/config";
import type { ActorContext } from "@/types";

/** Image-host rule (plan step 2.5): the public renderer only loads images
 *  from ALLOWED_IMAGE_HOSTS (mirrors apps/web/next.config.ts), so writes
 *  reject any other host up front instead of saving a broken image. */
export function assertAllowedImageHost(url: string, field: string): void {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    throw new Error(`VALIDATION: ${field} must be a valid URL`);
  }
  if (!(ALLOWED_IMAGE_HOSTS as readonly string[]).includes(host)) {
    throw new Error(`VALIDATION: ${field} host "${host}" is not allowed — images must be hosted on: ${ALLOWED_IMAGE_HOSTS.join(", ")}`);
  }
}

/* Write DTOs (plan step 4.1): controllers validate with zod and pass typed
 * input — services never coerce strings/numbers themselves. */
export interface ServiceCreateInput {
  name: string;
  description?: string | null;
  price: number;
  durationMins?: number | null;
  category?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}
export type ServiceUpdateInput = Partial<ServiceCreateInput>;

export interface GalleryCreateInput {
  imageUrl: string;
  caption?: string | null;
  sortOrder?: number;
}
export type GalleryUpdateInput = Partial<GalleryCreateInput>;

export interface OfferCreateInput {
  title: string;
  description?: string | null;
  validUntil?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}
export type OfferUpdateInput = Partial<OfferCreateInput>;

/** CRUD for the three merchant catalogue collections (services, gallery,
 *  offers). Scope always comes from the actor's JWT; super admins must name
 *  the merchant explicitly (query param at the controller layer). */
export class CatalogueService {
  private targetMerchantId(actor: ActorContext, explicit?: string): string {
    return isSuperAdmin(actor) ? (explicit ?? (() => { throw new Error("MERCHANT_SCOPE_REQUIRED"); })()) : ownMerchantId(actor);
  }

  // ---- Services ----
  listServices(actor: ActorContext, merchantId?: string) {
    return repositories.services.list(actor, this.targetMerchantId(actor, merchantId));
  }
  async createService(actor: ActorContext, body: ServiceCreateInput, merchantId?: string) {
    const mid = this.targetMerchantId(actor, merchantId);
    const row = await repositories.services.create(mid, {
      name: body.name, description: body.description ?? null,
      price: body.price, durationMins: body.durationMins ?? null,
      category: body.category ?? null, imageUrl: body.imageUrl ?? null,
      isActive: body.isActive !== false, sortOrder: body.sortOrder ?? 0,
    });
    await auditService.log(actor, { merchantId: mid, entityType: "Service", entityId: row.id, action: "CREATE", newValues: row });
    return row;
  }
  async updateService(actor: ActorContext, id: string, body: ServiceUpdateInput) {
    const before = await repositories.services.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const data: Record<string, unknown> = {};
    for (const f of ["name", "description", "price", "durationMins", "category", "imageUrl", "isActive", "sortOrder"] as const) {
      if (f in body) data[f] = body[f];
    }
    const row = await repositories.services.updateScoped(actor, id, data as never);
    if (!row) throw new Error("NOT_FOUND");
    await auditService.log(actor, { merchantId: before.merchantId, entityType: "Service", entityId: id, action: "UPDATE", oldValues: before, newValues: row });
    return row;
  }
  async deleteService(actor: ActorContext, id: string) {
    const before = await repositories.services.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const deleted = await repositories.services.deleteScoped(actor, id);
    if (!deleted) throw new Error("NOT_FOUND");
    await auditService.log(actor, { merchantId: before.merchantId, entityType: "Service", entityId: id, action: "DELETE", oldValues: before });
  }

  // ---- Gallery ----
  listGallery(actor: ActorContext, merchantId?: string) {
    return repositories.gallery.list(actor, this.targetMerchantId(actor, merchantId));
  }
  async createGalleryItem(actor: ActorContext, body: GalleryCreateInput, merchantId?: string) {
    const mid = this.targetMerchantId(actor, merchantId);
    assertAllowedImageHost(body.imageUrl, "imageUrl");
    const row = await repositories.gallery.create(mid, {
      imageUrl: body.imageUrl, caption: body.caption ?? null,
      sortOrder: body.sortOrder ?? 0,
    });
    await auditService.log(actor, { merchantId: mid, entityType: "GalleryItem", entityId: row.id, action: "CREATE", newValues: row });
    return row;
  }
  async updateGalleryItem(actor: ActorContext, id: string, body: GalleryUpdateInput) {
    const before = await repositories.gallery.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    if (body.imageUrl) assertAllowedImageHost(body.imageUrl, "imageUrl");
    const data: Record<string, unknown> = {};
    for (const f of ["imageUrl", "caption", "sortOrder"] as const) if (f in body) data[f] = body[f];
    const row = await repositories.gallery.updateScoped(actor, id, data as never);
    if (!row) throw new Error("NOT_FOUND");
    await auditService.log(actor, { merchantId: before.merchantId, entityType: "GalleryItem", entityId: id, action: "UPDATE", oldValues: before, newValues: row });
    return row;
  }
  async deleteGalleryItem(actor: ActorContext, id: string) {
    const before = await repositories.gallery.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const deleted = await repositories.gallery.deleteScoped(actor, id);
    if (!deleted) throw new Error("NOT_FOUND");
    await auditService.log(actor, { merchantId: before.merchantId, entityType: "GalleryItem", entityId: id, action: "DELETE", oldValues: before });
  }

  // ---- Offers ----
  listOffers(actor: ActorContext, merchantId?: string) {
    return repositories.offers.list(actor, this.targetMerchantId(actor, merchantId));
  }
  async createOffer(actor: ActorContext, body: OfferCreateInput, merchantId?: string) {
    const mid = this.targetMerchantId(actor, merchantId);
    const row = await repositories.offers.create(mid, {
      title: body.title, description: body.description ?? null,
      validUntil: parseValidUntil(body.validUntil),
      isActive: body.isActive !== false, sortOrder: body.sortOrder ?? 0,
    });
    await auditService.log(actor, { merchantId: mid, entityType: "Offer", entityId: row.id, action: "CREATE", newValues: row });
    return row;
  }
  async updateOffer(actor: ActorContext, id: string, body: OfferUpdateInput) {
    const before = await repositories.offers.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const data: Record<string, unknown> = {};
    for (const f of ["title", "description", "isActive", "sortOrder"] as const) if (f in body) data[f] = body[f];
    if ("validUntil" in body) data.validUntil = parseValidUntil(body.validUntil);
    const row = await repositories.offers.updateScoped(actor, id, data as never);
    if (!row) throw new Error("NOT_FOUND");
    await auditService.log(actor, { merchantId: before.merchantId, entityType: "Offer", entityId: id, action: "UPDATE", oldValues: before, newValues: row });
    return row;
  }
  async deleteOffer(actor: ActorContext, id: string) {
    const before = await repositories.offers.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const deleted = await repositories.offers.deleteScoped(actor, id);
    if (!deleted) throw new Error("NOT_FOUND");
    await auditService.log(actor, { merchantId: before.merchantId, entityType: "Offer", entityId: id, action: "DELETE", oldValues: before });
  }
}

function parseValidUntil(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error("VALIDATION: validUntil must be a valid date");
  return d;
}

export const catalogueService = new CatalogueService();
