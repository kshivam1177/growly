# Playbook: Add a notification channel (e.g. WhatsApp, phase 1.5)

1. Implement `NotificationChannel` (`apps/admin/src/server/services/
   notifications/channel.ts`): `key` from `NOTIFICATION_CHANNELS` in
   `@growly/shared`, `sendLead(ctx)` returning SENT / FAILED / SKIPPED with a
   human-readable detail. Graceful no-op (SKIPPED) when unconfigured — never
   throw for missing config.
2. Register the channel in `NotificationService`'s channel list. Nothing else
   changes: lead creation already fans out and writes `gg_notification_logs`.
3. Secrets (API tokens) go through `apps/admin/src/lib/env.ts` only.
   Per-merchant settings (recipient number, enable toggle) go on the Merchant
   model / admin settings UI — not env.
4. For WhatsApp specifically: the platform sends from ONE central Meta
   WhatsApp Business number to the merchant's own number (decided design);
   template messages must be pre-approved by Meta.
