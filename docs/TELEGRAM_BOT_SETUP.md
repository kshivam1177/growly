# Telegram bot setup + email notifications

How lead alerts reach a merchant. Two channels exist today — **Telegram**
and **Email** — and every new lead is fanned out to both; each attempt is
recorded in `gg_notification_logs` and shown in the admin under
**Leads → Notifications**, where a failed attempt can be re-sent with the
**Retry** button.

---

## Part 1 — Telegram (platform bot, one bot for all merchants)

Telegram alerts are sent by ONE platform bot owned by Growly. The bot
token is an infra secret (env); each merchant only supplies their chat ID.

### 1.1 Create the bot (owner, once)

1. Open Telegram and search for **@BotFather** (the official bot with the
   blue checkmark).
2. Send `/newbot`.
3. BotFather asks for a display name (e.g. `Growly Lead Alerts`) — type it.
4. It asks for a username, which must end in `bot` (e.g.
   `growly_leads_bot`). If the name is taken, try another.
5. BotFather replies with the bot token — a long string like
   `123456789:AAE…`. **Treat it like a password**: anyone holding it
   controls the bot. If it ever leaks, send `/revoke` to BotFather and
   update the env value.

### 1.2 Configure the platform (owner, once per environment)

1. In `apps/admin/.env` set:
   ```
   TELEGRAM_BOT_TOKEN="<the token from BotFather>"
   ```
2. Restart the admin app so the new env value is picked up
   (`npm run start` / your process manager). No code change is needed.
3. Until this is done, Telegram attempts are logged as
   `SKIPPED — TELEGRAM_BOT_TOKEN not configured` and leads still work
   normally.

### 1.3 Onboard a merchant (per merchant)

A bot cannot message someone who has never talked to it, so:

1. The merchant opens the bot in Telegram (search its username, or share
   the `https://t.me/<bot_username>` link) and presses **Start** (this
   sends `/start`).
2. Find the merchant's chat ID. In a browser, open:
   ```
   https://api.telegram.org/bot<TOKEN>/getUpdates
   ```
   (replace `<TOKEN>` with the bot token). In the JSON, find the update
   from the merchant and read `result[].message.chat.id` — a number like
   `123456789`. (If the list is empty, the merchant hasn't pressed Start
   yet, or the update has scrolled off — ask them to send any message to
   the bot and reload.)
3. In the admin portal, open **Settings** for that merchant (super admin
   picks the merchant; a merchant admin sees their own), scroll to
   **Lead alerts — Telegram**, paste the chat ID, tick
   **Send new enquiries to Telegram**, and **Save & Publish**.

### 1.4 Verify with a test lead

1. Open the merchant's public site and submit the enquiry form (or POST
   to `/api/v1/public/sites/<slug>/leads`).
2. The merchant should receive the message in Telegram within seconds:
   "New enquiry — <merchant>" with the customer's name, phone, service,
   preferred time and message.
3. In the admin, open **Leads → Notifications**: there should be a
   `telegram` row with status **SENT** for that lead. The same row exists
   in the database table `gg_notification_logs`.

### 1.5 Troubleshooting

Notification rows are `SENT`, `FAILED`, or `SKIPPED` with a human-readable
detail. SKIPPED is a graceful no-op — the lead itself is always saved.

| Log detail | Meaning | Fix |
| --- | --- | --- |
| `Telegram disabled for merchant` | The merchant's Telegram toggle is off (checked first). | Settings → Lead alerts — Telegram → tick the toggle, save. |
| `No telegramChatId configured` | Toggle is on but the chat ID is blank (checked second). | Do step 1.3: merchant presses Start, read the chat ID from `getUpdates`, paste it in Settings. |
| `TELEGRAM_BOT_TOKEN not configured` | The platform bot token env var is empty (checked third). | Set `TELEGRAM_BOT_TOKEN` in `apps/admin/.env` (step 1.2) and restart the admin app. |
| `Telegram API 401` | The token is wrong or was revoked in BotFather. | Get a fresh token from BotFather, update env, restart. |
| `Telegram API 400` / `403` | Bad chat ID, or the merchant blocked/deleted the bot chat. | Re-check the chat ID; ask the merchant to open the bot and press Start again. |
| `FAILED` with a timeout/network message | api.telegram.org was unreachable within 5s. | Transient — use the **Retry** button on the notification row once connectivity is back; a new log row records the re-send. |

---

## Part 2 — Email notifications

Email alerts are sent through an external email service over HTTP. The
recipient is always the merchant's own business **email** address (the
`Email` field in Settings → Business details).

### The 3 config variables

| Variable | Meaning |
| --- | --- |
| `emailBaseUrl` | The email service's full send endpoint URL (the channel POSTs to it exactly as configured). |
| access token | Sent as `Authorization: Bearer <token>`. Platform key: `emailInternalAccessToken`; merchant field: `emailAccessToken`. |
| sender config ID | Identifies which sender identity/config the service should send as. Platform key: `emailSenderConfigId`; merchant field: `emailSenderConfigId`. |

### Where they live (DB, never env)

- **Platform defaults** — `gg_platform_settings` keys `emailBaseUrl`,
  `emailInternalAccessToken`, `emailSenderConfigId`, edited by the super
  admin in **Platform Settings**. They ship empty (= unconfigured).
- **Per-merchant override** — Settings → **Lead alerts — Email**: the
  enable toggle (`emailNotifyEnabled`) plus base URL, access token and
  sender config ID stored on the merchant's own record. One merchant can
  use their own email service while another uses the platform defaults.

### Resolution order (per lead)

1. If the merchant's email toggle is off → `SKIPPED` ("Email notifications
   disabled for merchant"). If the merchant has no email address →
   `SKIPPED` ("No merchant email configured").
2. If the merchant has **all three** of their own values set, those are
   used. A partial merchant config is ignored.
3. Otherwise the three platform settings are used. If that resolved set
   is incomplete → `SKIPPED`, naming the missing keys.
4. Otherwise the channel POSTs and the result is `SENT` (2xx) or
   `FAILED` (non-2xx status or a network error/timeout after 5s). A
   FAILED row can be re-sent with the **Retry** button, exactly like
   Telegram.

### ⚠️ Assumed contract

> **ASSUMED CONTRACT — the owner's email service curl was not available
> when the email channel was written.** The channel assumes: HTTP POST to
> the configured base URL exactly as configured, headers
> `Content-Type: application/json` and `Authorization: Bearer <token>`,
> JSON body `{ senderConfigId, to, subject, text }`, where the subject is
> `New enquiry — <merchant name>` and the text carries the lead's name,
> phone, service, preferred time and message (same content as the
> Telegram alert). If the real service differs (path, auth header, body
> fields), **only `apps/admin/src/server/services/notifications/email.channel.ts`
> changes** — config, admin UI, logging and retry are unaffected.
