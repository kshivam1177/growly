-- AlterTable
ALTER TABLE "gg_merchants" ADD COLUMN     "email_access_token" TEXT,
ADD COLUMN     "email_base_url" TEXT,
ADD COLUMN     "email_notify_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "email_sender_config_id" TEXT;
