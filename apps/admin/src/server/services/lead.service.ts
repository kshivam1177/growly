import { z } from "zod";
import { repositories } from "../repositories";
import { publicRepository } from "../repositories/public.repository";
import { auditService, PUBLIC_ACTOR } from "./audit.service";
import { notificationService } from "./notifications/notification.service";
import { APP_CONFIG } from "@/config";
import type { ActorContext } from "@/types";
import type { LeadStatus } from "@/generated/prisma/client";

export const CreateLeadSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(2).max(120),
  phone: z.string().regex(/^[+\d][\d\s-]{7,15}$/, "Enter a valid phone number"),
  serviceId: z.string().optional().nullable(),
  preferredDateTime: z.string().datetime().optional().nullable(),
  message: z.string().max(1000).optional().nullable(),
  // Honeypot (plan step 5.1): a hidden field humans never fill. A filled
  // value means a bot — the endpoint answers 201 without writing anything.
  company: z.string().optional(),
});

/**
 * Lead spam brake (plan step 5.1): in-memory token bucket per (IP, slug) —
 * 10 submissions per 10 minutes, then RATE_LIMITED (429). Trade-off, also
 * recorded in the design Risks: visitors behind one shared NAT (an office
 * or a housing society) share a bucket, so a burst of genuine enquiries
 * from one network can be throttled; the window is short and the parlour's
 * phone/WhatsApp remain on the page. In-memory = per admin instance, which
 * matches MVP deployment (single instance).
 */
const LEAD_WINDOW_MS = 10 * 60 * 1000;
const LEAD_MAX = 10;
const leadBuckets = new Map<string, { count: number; windowStart: number }>();

function consumeLeadToken(ip: string | null | undefined, slug: string): void {
  const key = `${ip ?? ""}|${slug}`;
  const now = Date.now();
  const rec = leadBuckets.get(key);
  if (!rec || now - rec.windowStart > LEAD_WINDOW_MS) {
    leadBuckets.set(key, { count: 1, windowStart: now });
    return;
  }
  rec.count += 1;
  if (rec.count > LEAD_MAX) throw new Error("RATE_LIMITED");
}

export class LeadService {
  /** Public submission: merchant resolved server-side from the public slug.
   *  Uses the dedicated public repository (plan step 1.1) — no actor exists
   *  on this path and none is fabricated. */
  async createFromPublicSite(input: z.infer<typeof CreateLeadSchema>, meta?: { ipAddress?: string | null }) {
    // Honeypot first: pretend success, write nothing, notify nobody.
    if (input.company && input.company.trim().length > 0) {
      return { id: "ok" } as Awaited<ReturnType<typeof publicRepository.createLead>>;
    }
    consumeLeadToken(meta?.ipAddress, input.slug);
    const merchant = await publicRepository.findMerchantBySlug(input.slug);
    if (!merchant || !merchant.isActive) throw new Error("NOT_FOUND");

    let service: { id: string; name: string } | null = null;
    if (input.serviceId) {
      const found = await publicRepository.findServiceInMerchant(merchant.id, input.serviceId);
      if (found) service = { id: found.id, name: found.name };
    }

    const lead = await publicRepository.createLead({
      merchantId: merchant.id,
      name: input.name.trim(),
      phone: input.phone.trim(),
      serviceId: service?.id ?? null,
      preferredDateTime: input.preferredDateTime ? new Date(input.preferredDateTime) : null,
      message: input.message ?? null,
      source: APP_CONFIG.leadSourceWebsite,
    });

    // Lead creation is audited as a public/system event (plan step 3.4).
    await auditService.log(PUBLIC_ACTOR, {
      merchantId: merchant.id, entityType: "Lead", entityId: lead.id, action: "CREATE",
      newValues: { name: lead.name, phone: lead.phone, status: lead.status, source: lead.source },
    });

    // Fire-and-forget fan-out; every channel writes its own NotificationLog.
    void notificationService.notifyNewLead({
      merchant,
      lead: { ...lead, service: service ? { name: service.name } : null },
    }).catch((err) => console.error("Lead notification failed", err));

    return lead;
  }

  list(actor: ActorContext, merchantId?: string, opts?: { page?: number; pageSize?: number }) {
    return repositories.leads.list(actor, merchantId, opts);
  }

  /** Delete a lead (plan step 5.3): merchant admin for own merchant, super
   *  admin for any. Audited as DELETE with the removed row as old values. */
  async delete(actor: ActorContext, id: string) {
    const before = await repositories.leads.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const deleted = await repositories.leads.deleteScoped(actor, id);
    if (!deleted) throw new Error("NOT_FOUND");
    await auditService.log(actor, {
      merchantId: before.merchantId, entityType: "Lead", entityId: id, action: "DELETE",
      oldValues: { name: before.name, phone: before.phone, status: before.status },
    });
  }

  async setStatus(actor: ActorContext, id: string, status: LeadStatus) {
    const before = await repositories.leads.findScoped(actor, id);
    if (!before) throw new Error("NOT_FOUND");
    const row = await repositories.leads.updateScoped(actor, id, { status });
    if (!row) throw new Error("NOT_FOUND");
    await auditService.log(actor, {
      merchantId: before.merchantId, entityType: "Lead", entityId: id, action: "STATUS_CHANGE",
      oldValues: { status: before.status }, newValues: { status },
    });
    return row;
  }
}

export const leadService = new LeadService();
