import { repositories } from "../../repositories";
import { isSuperAdmin } from "@/lib/auth";
import { TelegramChannel } from "./telegram.channel";
import { EmailChannel } from "./email.channel";
import type { NotificationChannel, LeadNotificationContext } from "./channel";
import type { ActorContext } from "@/types";

/** Fans a lead out to every registered channel and persists a
 *  NotificationLog row per channel (sent / failed / skipped + reason). */
export class NotificationService {
  private channels: NotificationChannel[] = [new TelegramChannel(), new EmailChannel()];

  async notifyNewLead(ctx: LeadNotificationContext): Promise<void> {
    for (const channel of this.channels) {
      // Per-channel isolation (plan step 3.2): one channel's failure — in
      // sending OR in writing its log row — never affects the others.
      let result;
      try {
        result = await channel.sendLead(ctx);
      } catch (err) {
        result = { status: "FAILED" as const, detail: err instanceof Error ? err.message : "Channel error" };
      }
      await this.writeLog(ctx.merchant.id, ctx.lead.id, channel.key, result.status, result.detail);
    }
  }

  /** Log writes are retried once; after that the failure is reported to the
   *  console with the lead id — the lead row remains the durable record. */
  private async writeLog(merchantId: string, leadId: string, channel: string, status: "SENT" | "FAILED" | "SKIPPED", detail: string): Promise<void> {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await repositories.notifications.create({ merchantId, leadId, channel, status, detail });
        return;
      } catch (err) {
        if (attempt === 1) {
          console.error(`Notification log write failed for lead ${leadId} (channel ${channel})`, err);
        }
      }
    }
  }

  /** Scoped list for the admin notifications view. */
  list(actor: ActorContext, merchantId?: string) {
    return repositories.notifications.list(actor, merchantId);
  }

  /**
   * Re-drive (plan step 3.3, D7 option (a)): re-send one logged channel
   * attempt for its lead and write a NEW log row with the outcome. The
   * original row is kept as history. Scoped: a merchant admin may only
   * re-drive their own merchant's rows (foreign id = NOT_FOUND).
   */
  async retryLog(logId: string, actor: ActorContext) {
    const original = await repositories.notifications.findById(logId);
    if (!original || !original.leadId) throw new Error("NOT_FOUND");
    if (!isSuperAdmin(actor) && actor.merchantId !== original.merchantId) throw new Error("NOT_FOUND");

    const channel = this.channels.find((c) => c.key === original.channel);
    if (!channel) throw new Error(`VALIDATION: no channel registered for "${original.channel}"`);

    const merchant = await repositories.merchants.findById(original.merchantId);
    const lead = await repositories.leads.findById(original.leadId);
    if (!merchant || !lead) throw new Error("NOT_FOUND");

    let result;
    try {
      result = await channel.sendLead({ merchant, lead });
    } catch (err) {
      result = { status: "FAILED" as const, detail: err instanceof Error ? err.message : "Channel error" };
    }
    const row = await repositories.notifications.create({
      merchantId: merchant.id,
      leadId: lead.id,
      channel: channel.key,
      status: result.status,
      detail: result.detail,
    });
    return row;
  }
}

export const notificationService = new NotificationService();
