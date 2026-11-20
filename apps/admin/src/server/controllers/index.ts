import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authService } from "../services/auth.service";
import { merchantService } from "../services/merchant.service";
import { catalogueService } from "../services/catalogue.service";
import { leadService, CreateLeadSchema } from "../services/lead.service";
import { platformSettingsService } from "../services/platform-settings.service";
import { siteSchemaService } from "../services/site-schema.service";
import { previewService } from "../services/preview.service";
import { auditService } from "../services/audit.service";
import { notificationService } from "../services/notifications/notification.service";
import { setSessionCookie, clearSessionCookie } from "@/lib/auth";
import { APP_CONFIG, RESERVED_SLUGS, LEAD_STATUSES } from "@/config";
import { jsonOk, jsonError, mapError, withActor, withPublic, withCors } from "./http";
import type { LeadStatus } from "@/generated/prisma/client";
import type { ActorContext } from "@/types";

/** Controllers: parse + validate the HTTP request, call a service, shape the
 *  response. No business logic and no Prisma here. */
export const AuthController = {
  async login(req: NextRequest) {
    const body = await req.json().catch(() => null);
    const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(body);
    if (!parsed.success) return jsonError("Email and password are required", 422);
    try {
      const result = await authService.login(parsed.data.email, parsed.data.password, {
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: req.headers.get("user-agent"),
      });
      if (!result) return jsonError("Invalid email or password", 401);
      await setSessionCookie(result.token);
      return jsonOk({ user: result.user });
    } catch (err) {
      return mapError(err);
    }
  },
  async logout() {
    await clearSessionCookie();
    return jsonOk({ ok: true });
  },
  async me() {
    return withActor(async (actor) => jsonOk({
      user: { id: actor.userId, email: actor.email, role: actor.role, merchantId: actor.merchantId, permissions: actor.permissions },
    }));
  },
  async changePassword(req: NextRequest) {
    return withActor(async (actor) => {
      const body = await req.json().catch(() => null);
      const parsed = z.object({
        currentPassword: z.string().min(1),
        newPassword: z.string().min(8),
      }).safeParse(body);
      if (!parsed.success) return jsonError("currentPassword and newPassword (min 8 chars) are required", 422);
      return jsonOk(await authService.changePassword(actor, parsed.data.currentPassword, parsed.data.newPassword));
    });
  },
};

export const UserController = {
  setStatus(req: NextRequest, id: string) {
    return withActor(async (actor) => {
      const body = await req.json().catch(() => null);
      const parsed = z.object({ isActive: z.boolean() }).safeParse(body);
      if (!parsed.success) return jsonError("isActive (boolean) is required", 422);
      return jsonOk(await authService.setUserStatus(actor, id, parsed.data.isActive));
    });
  },
};

/** Shared pagination parsing (plan step 4.2): page ≥ 1, pageSize 1–200, default 50. */
function pageParams(req: NextRequest): { page: number; pageSize: number } {
  const page = Number(req.nextUrl.searchParams.get("page") ?? 1);
  const pageSize = Number(req.nextUrl.searchParams.get("pageSize") ?? 50);
  return {
    page: Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1,
    pageSize: Number.isFinite(pageSize) ? Math.min(200, Math.max(1, Math.floor(pageSize))) : 50,
  };
}

const MerchantUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  tagline: z.string().nullable().optional(),
  about: z.string().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
  heroImageUrl: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  whatsappNumber: z.string().nullable().optional(),
  googleMapsUrl: z.string().nullable().optional(),
  timingsText: z.string().nullable().optional(),
  telegramChatId: z.string().nullable().optional(),
  telegramEnabled: z.boolean().optional(),
  emailNotifyEnabled: z.boolean().optional(),
  // Empty/null = unset (platform defaults apply); a non-empty value must be
  // a valid http(s) URL — it is the email service's full send endpoint.
  emailBaseUrl: z.string().nullable().optional().superRefine((v, ctx) => {
    if (v == null || v.trim() === "") return;
    let ok = false;
    try { const u = new URL(v); ok = u.protocol === "http:" || u.protocol === "https:"; } catch { ok = false; }
    if (!ok) ctx.addIssue({ code: "custom", message: "emailBaseUrl must be a valid http(s) URL" });
  }),
  emailAccessToken: z.string().nullable().optional(),
  emailSenderConfigId: z.string().nullable().optional(),
  templateId: z.string().optional(),
  themePalette: z.string().optional(),
  fontPair: z.string().optional(),
  heroStyle: z.string().optional(),
  animationsEnabled: z.boolean().optional(),
  sections: z.array(z.object({ key: z.string(), enabled: z.boolean() })).optional(),
});

export const MerchantController = {
  list(req: NextRequest) {
    return withActor(async (actor) => jsonOk(await merchantService.listForAdmin(actor, pageParams(req))));
  },
  create(req: NextRequest) {
    return withActor(async (actor) => {
      const body = await req.json();
      const parsed = z.object({
        name: z.string().min(2),
        slug: z.string().regex(/^[a-z0-9-]+$/)
          .refine((s) => !(RESERVED_SLUGS as readonly string[]).includes(s), "This slug is reserved"),
        adminEmail: z.string().email(), adminPassword: z.string().min(8),
        adminName: z.string().optional(), city: z.string().optional(), phone: z.string().optional(),
      }).safeParse(body);
      if (!parsed.success) return jsonError("Invalid merchant payload", 422);
      return jsonOk(await merchantService.createWithAdmin(actor, parsed.data), 201);
    });
  },
  get(req: NextRequest) {
    return withActor(async (actor) => jsonOk(await merchantService.getForAdmin(actor, req.nextUrl.searchParams.get("merchantId") ?? undefined)));
  },
  update(req: NextRequest) {
    return withActor(async (actor) => {
      const body = await req.json().catch(() => null);
      const parsed = MerchantUpdateSchema.safeParse(body);
      if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid merchant payload", 422);
      return jsonOk(await merchantService.update(actor, parsed.data as Record<string, unknown>, req.nextUrl.searchParams.get("merchantId") ?? undefined));
    });
  },
  setActive(req: NextRequest, id: string) {
    return withActor(async (actor) => {
      const body = await req.json();
      return jsonOk(await merchantService.setActive(actor, id, Boolean(body.isActive)));
    });
  },
};

type ListFn = (actor: ActorContext, merchantId?: string) => Promise<unknown>;
type CreateFn = (actor: ActorContext, body: never, merchantId?: string) => Promise<unknown>;
type UpdateFn = (actor: ActorContext, id: string, body: never) => Promise<unknown>;
type RemoveFn = (actor: ActorContext, id: string) => Promise<unknown>;

/** Zod schemas own the types for every catalogue write (plan step 4.1):
 *  a non-numeric price or a bogus value is a 422 here, never a 500 in a
 *  service. Unknown keys are stripped. */
const ServiceCreateSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  price: z.number().int().min(0),
  durationMins: z.number().int().positive().nullable().optional(),
  category: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});
const GalleryCreateSchema = z.object({
  imageUrl: z.string().min(1),
  caption: z.string().nullable().optional(),
  sortOrder: z.number().int().optional(),
});
const OfferCreateSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  validUntil: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

function catalogueController(
  list: ListFn, create: CreateFn, update: UpdateFn, remove: RemoveFn,
  createSchema: z.ZodType, updateSchema: z.ZodType,
) {
  return {
    list(req: NextRequest) {
      return withActor(async (actor) => jsonOk(await list(actor, req.nextUrl.searchParams.get("merchantId") ?? undefined)));
    },
    create(req: NextRequest) {
      return withActor(async (actor) => {
        const body = await req.json().catch(() => null);
        const parsed = createSchema.safeParse(body);
        if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid payload", 422);
        return jsonOk(await create(actor, parsed.data as never, req.nextUrl.searchParams.get("merchantId") ?? undefined), 201);
      });
    },
    update(req: NextRequest, id: string) {
      return withActor(async (actor) => {
        const body = await req.json().catch(() => null);
        const parsed = updateSchema.safeParse(body);
        if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid payload", 422);
        return jsonOk(await update(actor, id, parsed.data as never));
      });
    },
    remove(_req: NextRequest, id: string) {
      return withActor(async (actor) => {
        await remove(actor, id);
        return jsonOk({ ok: true });
      });
    },
  };
}

// Arrow wrappers keep `this` bound to the service instance.
export const ServiceController = catalogueController(
  (a, m) => catalogueService.listServices(a, m), (a, b, m) => catalogueService.createService(a, b, m),
  (a, id, b) => catalogueService.updateService(a, id, b), (a, id) => catalogueService.deleteService(a, id),
  ServiceCreateSchema, ServiceCreateSchema.partial(),
);
export const GalleryController = catalogueController(
  (a, m) => catalogueService.listGallery(a, m), (a, b, m) => catalogueService.createGalleryItem(a, b, m),
  (a, id, b) => catalogueService.updateGalleryItem(a, id, b), (a, id) => catalogueService.deleteGalleryItem(a, id),
  GalleryCreateSchema, GalleryCreateSchema.partial(),
);
export const OfferController = catalogueController(
  (a, m) => catalogueService.listOffers(a, m), (a, b, m) => catalogueService.createOffer(a, b, m),
  (a, id, b) => catalogueService.updateOffer(a, id, b), (a, id) => catalogueService.deleteOffer(a, id),
  OfferCreateSchema, OfferCreateSchema.partial(),
);

export const LeadController = {
  createPublic(req: NextRequest, slug: string) {
    return withPublic(async () => {
      const body = await req.json().catch(() => null);
      const parsed = CreateLeadSchema.safeParse({ ...(body ?? {}), slug });
      if (!parsed.success) return withCors(jsonError(parsed.error.issues[0]?.message ?? "Invalid lead", 422));
      const lead = await leadService.createFromPublicSite(parsed.data, {
        ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      });
      return withCors(jsonOk({ id: lead.id }, 201));
    });
  },
  list(req: NextRequest) {
    return withActor(async (actor) => jsonOk(await leadService.list(actor, req.nextUrl.searchParams.get("merchantId") ?? undefined, pageParams(req))));
  },
  setStatus(req: NextRequest, id: string) {
    return withActor(async (actor) => {
      const body = await req.json().catch(() => null);
      const parsed = z.object({ status: z.enum(LEAD_STATUSES) }).safeParse(body);
      if (!parsed.success) return jsonError("status must be one of: " + LEAD_STATUSES.join(", "), 422);
      return jsonOk(await leadService.setStatus(actor, id, parsed.data.status as LeadStatus));
    });
  },
  remove(_req: NextRequest, id: string) {
    return withActor(async (actor) => {
      await leadService.delete(actor, id);
      return jsonOk({ ok: true });
    });
  },
};

export const NotificationController = {
  list(req: NextRequest) {
    return withActor(async (actor) => jsonOk(await notificationService.list(actor, req.nextUrl.searchParams.get("merchantId") ?? undefined)));
  },
  retry(_req: NextRequest, id: string) {
    return withActor(async (actor) => jsonOk(await notificationService.retryLog(id, actor), 201));
  },
};

export const AuditController = {
  list(req: NextRequest) {
    return withActor(async (actor) => jsonOk(await auditService.list(actor, req.nextUrl.searchParams.get("merchantId") ?? undefined, pageParams(req))));
  },
};

export const PlatformSettingsController = {
  list() {
    return withActor(async (actor) => jsonOk(await platformSettingsService.list(actor)));
  },
  set(req: NextRequest) {
    return withActor(async (actor) => {
      const body = await req.json();
      if (typeof body.key !== "string") return jsonError("key is required", 422);
      return jsonOk(await platformSettingsService.set(actor, body.key, body.value));
    });
  },
};

export const PublicSiteController = {
  /** The schema document apps/web renders. ?preview=<token> applies draft overrides. */
  getSchema(req: NextRequest, slug: string) {
    return withPublic(async () => {
      const token = req.nextUrl.searchParams.get("preview");
      let overrides;
      if (token) {
        overrides = await previewService.verifyToken(token, slug);
        if (!overrides) return withCors(jsonError("Invalid or expired preview token", 401));
      }
      const state = await siteSchemaService.getMerchantState(slug);
      // Tombstone semantics (plan step 2.3): a merchant that does not exist
      // or is disabled is GONE (410 SITE_GONE) on the public path, so
      // apps/web can distinguish "gone" from "temporarily down" and stop
      // serving its cached copy. Preview-token access to a disabled
      // merchant keeps working so admins can prepare a site before launch.
      if (!state.exists || (!state.isActive && !overrides)) {
        return withCors(NextResponse.json({ error: "Site unavailable", code: "SITE_GONE" }, { status: 410 }));
      }
      const doc = await siteSchemaService.composeBySlug(slug, overrides);
      if (!doc) return withCors(NextResponse.json({ error: "Site unavailable", code: "SITE_GONE" }, { status: 410 }));
      return withCors(jsonOk(doc));
    });
  },
};

export const PreviewController = {
  issue(req: NextRequest) {
    return withActor(async (actor) => {
      const body = await req.json().catch(() => ({}));
      const parsed = z.object({
        merchantId: z.string().optional(),
        templateId: z.string().optional(), paletteId: z.string().optional(),
        fontPairId: z.string().optional(), heroStyle: z.string().optional(),
        animations: z.boolean().optional(),
      }).safeParse(body);
      if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid preview payload", 422);
      const overrides = {
        templateId: parsed.data.templateId, paletteId: parsed.data.paletteId, fontPairId: parsed.data.fontPairId,
        heroStyle: parsed.data.heroStyle, animations: parsed.data.animations,
      };
      let merchant;
      try {
        merchant = await merchantService.getForAdmin(actor, parsed.data.merchantId);
      } catch {
        return jsonError("Merchant not found", 404);
      }
      const token = await previewService.issueToken(actor, parsed.data.merchantId, overrides);
      return jsonOk({ token, previewUrl: previewService.previewUrl(merchant.slug, token), expiresInSeconds: APP_CONFIG.previewTokenTtlSeconds });
    });
  },
};

export { NextResponse };
