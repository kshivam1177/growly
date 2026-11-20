import { repositories } from "../../repositories";
import { NOTIFICATION_CHANNELS } from "@/config";
import type { NotificationChannel, LeadNotificationContext, NotificationResult } from "./channel";

/**
 * ASSUMED CONTRACT — the owner's email service curl was not available when
 * this was written. If the real service differs (path, auth header, body
 * fields), only this file changes.
 *
 * Assumed contract: HTTP POST to the configured base URL exactly as
 * configured (the base URL is the full send endpoint), headers
 * `Content-Type: application/json` and `Authorization: Bearer <token>`,
 * JSON body `{ senderConfigId, to, subject, text }`. Any 2xx = SENT.
 *
 * Config resolution (business config lives in the DB, never env):
 * 1. The merchant's own `emailBaseUrl` + `emailAccessToken` +
 *    `emailSenderConfigId` — used only when ALL three are set.
 * 2. Otherwise the platform settings `emailBaseUrl`,
 *    `emailInternalAccessToken`, `emailSenderConfigId`
 *    (gg_platform_settings; the seed is their source of defaults).
 * An incomplete resolved set is a graceful SKIPPED, never a throw.
 * Recipient is always the merchant's own `email`.
 */
export class EmailChannel implements NotificationChannel {
  readonly key = NOTIFICATION_CHANNELS.EMAIL;

  async sendLead({ merchant, lead }: LeadNotificationContext): Promise<NotificationResult> {
    if (!merchant.emailNotifyEnabled) return { status: "SKIPPED", detail: "Email notifications disabled for merchant" };
    if (!merchant.email) return { status: "SKIPPED", detail: "No merchant email configured" };

    const config = await this.resolveConfig(merchant);
    if ("missing" in config) {
      return { status: "SKIPPED", detail: `Email service not configured: missing ${config.missing.join(", ")}` };
    }

    const lines = [
      "New enquiry — " + merchant.name,
      "",
      `Name: ${lead.name}`,
      `Phone: ${lead.phone}`,
      ...(lead.service?.name ? [`Service: ${lead.service.name}`] : []),
      ...(lead.preferredDateTime ? [`Preferred: ${new Date(lead.preferredDateTime).toLocaleString("en-IN")}`] : []),
      ...(lead.message ? [`Message: ${lead.message}`] : []),
    ];
    try {
      const res = await fetch(config.baseUrl, {
        // Bounded wait, same as the Telegram channel: a hung email service
        // must not hang the lead fan-out; the abort surfaces as FAILED.
        signal: AbortSignal.timeout(5000),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.accessToken}`,
        },
        body: JSON.stringify({
          senderConfigId: config.senderConfigId,
          to: merchant.email,
          subject: `New enquiry — ${merchant.name}`,
          text: lines.join("\n"),
        }),
      });
      if (!res.ok) return { status: "FAILED", detail: `Email service ${res.status}` };
      return { status: "SENT", detail: "Email sent" };
    } catch (err) {
      return { status: "FAILED", detail: err instanceof Error ? err.message : "Email send failed" };
    }
  }

  /** Merchant override wins only as a complete set; otherwise fall back to
   *  the platform settings read through the platform-settings repository. */
  private async resolveConfig(merchant: LeadNotificationContext["merchant"]): Promise<
    | { baseUrl: string; accessToken: string; senderConfigId: string }
    | { missing: string[] }
  > {
    const own = {
      baseUrl: merchant.emailBaseUrl?.trim() ?? "",
      accessToken: merchant.emailAccessToken?.trim() ?? "",
      senderConfigId: merchant.emailSenderConfigId?.trim() ?? "",
    };
    if (own.baseUrl && own.accessToken && own.senderConfigId) return own;

    const rows = await repositories.platformSettings.list();
    const settings = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
    const platform = {
      baseUrl: typeof settings.emailBaseUrl === "string" ? settings.emailBaseUrl.trim() : "",
      accessToken: typeof settings.emailInternalAccessToken === "string" ? settings.emailInternalAccessToken.trim() : "",
      senderConfigId: typeof settings.emailSenderConfigId === "string" ? settings.emailSenderConfigId.trim() : "",
    };
    const missing: string[] = [];
    if (!platform.baseUrl) missing.push("emailBaseUrl");
    if (!platform.accessToken) missing.push("emailInternalAccessToken");
    if (!platform.senderConfigId) missing.push("emailSenderConfigId");
    return missing.length ? { missing } : platform;
  }
}
