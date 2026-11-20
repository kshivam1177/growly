import { env } from "@/lib/env";
import { NOTIFICATION_CHANNELS } from "@/config";
import type { NotificationChannel, LeadNotificationContext, NotificationResult } from "./channel";

export class TelegramChannel implements NotificationChannel {
  readonly key = NOTIFICATION_CHANNELS.TELEGRAM;

  async sendLead({ merchant, lead }: LeadNotificationContext): Promise<NotificationResult> {
    if (!merchant.telegramEnabled) return { status: "SKIPPED", detail: "Telegram disabled for merchant" };
    if (!merchant.telegramChatId) return { status: "SKIPPED", detail: "No telegramChatId configured" };
    if (!env.TELEGRAM_BOT_TOKEN) return { status: "SKIPPED", detail: "TELEGRAM_BOT_TOKEN not configured" };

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
      const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        // Bounded wait (plan step 3.1): a hung Telegram API must not hang
        // the lead fan-out; the abort surfaces as FAILED below.
        signal: AbortSignal.timeout(5000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: merchant.telegramChatId, text: lines.join("\n") }),
      });
      if (!res.ok) return { status: "FAILED", detail: `Telegram API ${res.status}` };
      return { status: "SENT", detail: "Telegram message sent" };
    } catch (err) {
      return { status: "FAILED", detail: err instanceof Error ? err.message : "Telegram send failed" };
    }
  }
}
