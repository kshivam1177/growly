import type { Lead, Merchant } from "@/generated/prisma/client";

export interface LeadNotificationContext {
  merchant: Merchant;
  lead: Lead & { service?: { name: string } | null };
}

export interface NotificationResult {
  status: "SENT" | "FAILED" | "SKIPPED";
  detail: string;
}

/** A lead-notification channel. Add WhatsApp in phase 1.5 by implementing
 *  this interface and registering it in NotificationService — nothing else
 *  changes. See docs/agent-skills/add-a-notification-channel.md. */
export interface NotificationChannel {
  readonly key: string;
  sendLead(ctx: LeadNotificationContext): Promise<NotificationResult>;
}
