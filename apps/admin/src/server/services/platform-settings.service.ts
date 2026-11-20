import { repositories } from "../repositories";
import { auditService } from "./audit.service";
import { isSuperAdmin } from "@/lib/auth";
import type { ActorContext } from "@/types";

/**
 * Business configuration that must NOT live in env (see AGENTS.md).
 *
 * Setting semantics (plan step 4.4). The SEED is the single source of
 * defaults (apps/admin/prisma/seed.ts) — there is deliberately no second
 * defaults constant here to drift against it:
 * - `platformName`: display name of the platform.
 * - `supportEmail`: platform support contact shown to merchants.
 * - `defaultLeadNotificationChannels`: channel keys a new merchant starts
 *   with; today "telegram" and "email" exist (see NOTIFICATION_CHANNELS).
 * - `emailBaseUrl`, `emailInternalAccessToken`, `emailSenderConfigId`:
 *   platform-default email-notification service config, used by the email
 *   channel when a merchant has not set a complete config of their own
 *   (see notifications/email.channel.ts). Empty string = unconfigured.
 * `maintenanceMode` was removed: it was defined but enforced nowhere.
 */

export class PlatformSettingsService {
  async list(actor: ActorContext) {
    if (!isSuperAdmin(actor)) throw new Error("FORBIDDEN");
    const rows = await repositories.platformSettings.list();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }
  async set(actor: ActorContext, key: string, value: unknown) {
    if (!isSuperAdmin(actor)) throw new Error("FORBIDDEN");
    // Record the old value alongside the new one (plan step 3.4).
    const before = Object.fromEntries((await repositories.platformSettings.list()).map((r) => [r.key, r.value]));
    const row = await repositories.platformSettings.upsert(key, value as never);
    await auditService.log(actor, {
      merchantId: null, entityType: "PlatformSetting", entityId: key, action: "UPDATE",
      oldValues: { [key]: before[key] ?? null }, newValues: { [key]: value },
    });
    return row;
  }
}

export const platformSettingsService = new PlatformSettingsService();
