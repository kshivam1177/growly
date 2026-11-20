import { prisma } from "@/lib/prisma";
import { MerchantScopedRepository } from "./base.repository";
import { isSuperAdmin } from "@/lib/auth";
import type { ActorContext } from "@/types";

/** The Prisma client type repositories use. A transaction client is
 *  structurally compatible for the single-model calls repositories make,
 *  so transactional services pass it where a call must join a transaction
 *  (plan steps 1.4 / 3.5 pattern). */
export type DbClient = typeof prisma;

export function withTransaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
  return prisma.$transaction((tx) => fn(tx as unknown as DbClient));
}

export interface PageOpts { page?: number; pageSize?: number }

export function pageOpts(opts?: PageOpts): { page: number; pageSize: number; skip: number; take: number } {
  const page = Math.max(1, Math.floor(opts?.page ?? 1));
  const pageSize = Math.min(200, Math.max(1, Math.floor(opts?.pageSize ?? 50)));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}

export class MerchantRepository extends MerchantScopedRepository {
  async listAll(opts?: PageOpts) {
    const { page, pageSize, skip, take } = pageOpts(opts);
    const [items, total] = await Promise.all([
      this.db.merchant.findMany({ orderBy: { createdAt: "desc" }, skip, take }),
      this.db.merchant.count(),
    ]);
    return { items, total, page, pageSize };
  }
  findById(id: string) {
    return this.db.merchant.findUnique({ where: { id } });
  }
  findBySlug(slug: string) {
    return this.db.merchant.findUnique({ where: { slug } });
  }
  create(data: Parameters<typeof prisma.merchant.create>[0]["data"], db: DbClient = this.db) {
    return db.merchant.create({ data });
  }
  update(id: string, data: Parameters<typeof prisma.merchant.update>[0]["data"]) {
    return this.db.merchant.update({ where: { id }, data });
  }
}

export class UserRepository {
  private db = prisma;
  findByEmail(email: string) {
    return this.db.user.findUnique({ where: { email } });
  }
  findById(id: string) {
    return this.db.user.findUnique({ where: { id } });
  }
  create(data: Parameters<typeof prisma.user.create>[0]["data"], db: DbClient = this.db) {
    return db.user.create({ data });
  }
  update(id: string, data: Parameters<typeof prisma.user.update>[0]["data"]) {
    return this.db.user.update({ where: { id }, data });
  }
}

/**
 * Scoped-write helpers (plan step 1.2). Cross-scope id access is pinned to
 * "not found": for a merchant admin, a foreign id and a nonexistent id are
 * indistinguishable (no existence oracle). Super admins are unscoped on
 * id-based writes — they name the merchant explicitly at list/create time.
 */
function scopeFragment(actor: ActorContext): { merchantId?: string } {
  return isSuperAdmin(actor) ? {} : { merchantId: actor.merchantId ?? "__none__" };
}

export class ServiceRepository extends MerchantScopedRepository {
  list(actor: ActorContext, merchantId?: string, activeOnly = false) {
    return this.db.service.findMany({
      where: { ...this.scopeWhere(actor, merchantId), ...(activeOnly ? { isActive: true } : {}) },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }
  async findScoped(actor: ActorContext, id: string) {
    const row = await this.db.service.findUnique({ where: { id } });
    if (!row) return null;
    if (!isSuperAdmin(actor) && actor.merchantId !== row.merchantId) return null;
    return row;
  }
  create(merchantId: string, data: Omit<Parameters<typeof prisma.service.create>[0]["data"], "merchant" | "merchantId">) {
    return this.db.service.create({ data: { ...data, merchantId } });
  }
  /** Single-query scoped update: id + scope in one `where`. Null = not found in scope. */
  async updateScoped(actor: ActorContext, id: string, data: Parameters<typeof prisma.service.update>[0]["data"]) {
    const res = await this.db.service.updateMany({ where: { id, ...scopeFragment(actor) }, data });
    if (res.count === 0) return null;
    return this.db.service.findUnique({ where: { id } });
  }
  async deleteScoped(actor: ActorContext, id: string): Promise<boolean> {
    const res = await this.db.service.deleteMany({ where: { id, ...scopeFragment(actor) } });
    return res.count > 0;
  }
}

export class GalleryRepository extends MerchantScopedRepository {
  list(actor: ActorContext, merchantId?: string) {
    return this.db.galleryItem.findMany({
      where: this.scopeWhere(actor, merchantId),
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }
  async findScoped(actor: ActorContext, id: string) {
    const row = await this.db.galleryItem.findUnique({ where: { id } });
    if (!row) return null;
    if (!isSuperAdmin(actor) && actor.merchantId !== row.merchantId) return null;
    return row;
  }
  create(merchantId: string, data: { imageUrl: string; caption?: string | null; sortOrder?: number }) {
    return this.db.galleryItem.create({ data: { ...data, merchantId } });
  }
  async updateScoped(actor: ActorContext, id: string, data: Parameters<typeof prisma.galleryItem.update>[0]["data"]) {
    const res = await this.db.galleryItem.updateMany({ where: { id, ...scopeFragment(actor) }, data });
    if (res.count === 0) return null;
    return this.db.galleryItem.findUnique({ where: { id } });
  }
  async deleteScoped(actor: ActorContext, id: string): Promise<boolean> {
    const res = await this.db.galleryItem.deleteMany({ where: { id, ...scopeFragment(actor) } });
    return res.count > 0;
  }
}

export class OfferRepository extends MerchantScopedRepository {
  list(actor: ActorContext, merchantId?: string, activeOnly = false) {
    return this.db.offer.findMany({
      where: { ...this.scopeWhere(actor, merchantId), ...(activeOnly ? { isActive: true } : {}) },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  }
  async findScoped(actor: ActorContext, id: string) {
    const row = await this.db.offer.findUnique({ where: { id } });
    if (!row) return null;
    if (!isSuperAdmin(actor) && actor.merchantId !== row.merchantId) return null;
    return row;
  }
  create(merchantId: string, data: Omit<Parameters<typeof prisma.offer.create>[0]["data"], "merchant" | "merchantId">) {
    return this.db.offer.create({ data: { ...data, merchantId } });
  }
  async updateScoped(actor: ActorContext, id: string, data: Parameters<typeof prisma.offer.update>[0]["data"]) {
    const res = await this.db.offer.updateMany({ where: { id, ...scopeFragment(actor) }, data });
    if (res.count === 0) return null;
    return this.db.offer.findUnique({ where: { id } });
  }
  async deleteScoped(actor: ActorContext, id: string): Promise<boolean> {
    const res = await this.db.offer.deleteMany({ where: { id, ...scopeFragment(actor) } });
    return res.count > 0;
  }
}

export class LeadRepository extends MerchantScopedRepository {
  async list(actor: ActorContext, merchantId?: string, opts?: PageOpts) {
    // Super admin with no explicit merchant sees leads across all merchants.
    const where = !merchantId && actor.role === "SUPER_ADMIN" ? {} : this.scopeWhere(actor, merchantId);
    const { page, pageSize, skip, take } = pageOpts(opts);
    const [items, total] = await Promise.all([
      this.db.lead.findMany({
        where,
        include: { service: { select: { name: true } }, merchant: { select: { name: true, slug: true } } },
        orderBy: { createdAt: "desc" },
        skip, take,
      }),
      this.db.lead.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
  async findScoped(actor: ActorContext, id: string) {
    const row = await this.db.lead.findUnique({ where: { id } });
    if (!row) return null;
    if (!isSuperAdmin(actor) && actor.merchantId !== row.merchantId) return null;
    return row;
  }
  /** Unscoped read for internal service use (notification re-drive) — the
   *  caller performs its own scope check before using the row. */
  findById(id: string) {
    return this.db.lead.findUnique({
      where: { id },
      include: { service: { select: { name: true } } },
    });
  }
  create(data: Parameters<typeof prisma.lead.create>[0]["data"]) {
    return this.db.lead.create({ data });
  }
  async updateScoped(actor: ActorContext, id: string, data: Parameters<typeof prisma.lead.update>[0]["data"]) {
    const res = await this.db.lead.updateMany({ where: { id, ...scopeFragment(actor) }, data });
    if (res.count === 0) return null;
    return this.db.lead.findUnique({ where: { id } });
  }
  async deleteScoped(actor: ActorContext, id: string): Promise<boolean> {
    const res = await this.db.lead.deleteMany({ where: { id, ...scopeFragment(actor) } });
    return res.count > 0;
  }
}

export class AuditRepository {
  private db = prisma;
  create(data: Parameters<typeof prisma.auditLog.create>[0]["data"], db: DbClient = this.db) {
    return db.auditLog.create({ data });
  }
  async list(actor: ActorContext, merchantId?: string, opts?: PageOpts) {
    const where = actor.role === "SUPER_ADMIN"
      ? (merchantId ? { merchantId } : {})
      : { merchantId: actor.merchantId ?? "__none__" };
    const { page, pageSize, skip, take } = pageOpts(opts);
    const [items, total] = await Promise.all([
      this.db.auditLog.findMany({
        where,
        include: { actor: { select: { email: true } }, merchant: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        skip, take,
      }),
      this.db.auditLog.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }
}

export class NotificationLogRepository {
  private db = prisma;
  create(data: Parameters<typeof prisma.notificationLog.create>[0]["data"]) {
    return this.db.notificationLog.create({ data });
  }
  findById(id: string) {
    return this.db.notificationLog.findUnique({ where: { id } });
  }
  list(actor: ActorContext, merchantId?: string) {
    const where = actor.role === "SUPER_ADMIN"
      ? (merchantId ? { merchantId } : {})
      : { merchantId: actor.merchantId ?? "__none__" };
    return this.db.notificationLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
    });
  }
}

export class PlatformSettingsRepository {
  private db = prisma;
  list() {
    return this.db.platformSetting.findMany({ orderBy: { key: "asc" } });
  }
  upsert(key: string, value: Parameters<typeof prisma.platformSetting.upsert>[0]["create"]["value"]) {
    return this.db.platformSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }
}

export const repositories = {
  merchants: new MerchantRepository(),
  users: new UserRepository(),
  services: new ServiceRepository(),
  gallery: new GalleryRepository(),
  offers: new OfferRepository(),
  leads: new LeadRepository(),
  audit: new AuditRepository(),
  notifications: new NotificationLogRepository(),
  platformSettings: new PlatformSettingsRepository(),
};
