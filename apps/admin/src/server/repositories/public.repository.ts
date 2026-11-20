import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Dedicated public read/write path (plan step 1.1).
 *
 * The public site surface (schema document + lead submission) has NO actor:
 * there is no session to scope by, and fabricating a privileged actor to
 * reuse the admin repositories made merchant isolation a convention instead
 * of a property of the code path. Every method here takes the merchant id
 * resolved server-side from the public slug and puts it in the `where`
 * clause. Nothing in this file can read or write across merchants.
 */
export class PublicRepository {
  private db = prisma;

  findMerchantBySlug(slug: string) {
    return this.db.merchant.findUnique({ where: { slug } });
  }

  listActiveServices(merchantId: string) {
    return this.db.service.findMany({
      where: { merchantId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }

  listGallery(merchantId: string) {
    return this.db.galleryItem.findMany({
      where: { merchantId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  }

  listActiveOffers(merchantId: string) {
    return this.db.offer.findMany({
      where: { merchantId, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
  }

  /** The service-belongs-to-merchant check is part of the query, not a
   *  post-read comparison: a foreign service id simply finds nothing. */
  findServiceInMerchant(merchantId: string, serviceId: string) {
    return this.db.service.findFirst({ where: { id: serviceId, merchantId } });
  }

  createLead(data: Prisma.LeadUncheckedCreateInput) {
    return this.db.lead.create({ data });
  }
}

export const publicRepository = new PublicRepository();
