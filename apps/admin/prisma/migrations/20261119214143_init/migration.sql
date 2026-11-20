-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'MERCHANT_ADMIN', 'MERCHANT_STAFF');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'CONTACTED', 'BOOKED', 'DONE', 'LOST');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'STATUS_CHANGE');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('SENT', 'FAILED', 'SKIPPED');

-- CreateTable
CREATE TABLE "gg_merchants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "tagline" TEXT,
    "about" TEXT,
    "logo_url" TEXT,
    "hero_image_url" TEXT,
    "address" TEXT,
    "city" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "whatsapp_number" TEXT,
    "google_maps_url" TEXT,
    "timings_text" TEXT,
    "telegram_chat_id" TEXT,
    "telegram_enabled" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "template_id" TEXT NOT NULL DEFAULT 'parlour-classic',
    "theme_palette" TEXT NOT NULL DEFAULT 'rosewood',
    "font_pair" TEXT NOT NULL DEFAULT 'classic-serif',
    "hero_style" TEXT NOT NULL DEFAULT 'editorial',
    "animations_enabled" BOOLEAN NOT NULL DEFAULT true,
    "sections" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_merchants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "merchant_id" TEXT,
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_services" (
    "id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" INTEGER NOT NULL,
    "duration_mins" INTEGER,
    "category" TEXT,
    "image_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_gallery_items" (
    "id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "caption" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_gallery_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_offers" (
    "id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "valid_until" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_leads" (
    "id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "service_id" TEXT,
    "preferred_datetime" TIMESTAMP(3),
    "message" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "source" TEXT NOT NULL DEFAULT 'website',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_notification_logs" (
    "id" TEXT NOT NULL,
    "merchant_id" TEXT NOT NULL,
    "lead_id" TEXT,
    "channel" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL,
    "detail" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gg_notification_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_audit_logs" (
    "id" TEXT NOT NULL,
    "merchant_id" TEXT,
    "actor_user_id" TEXT NOT NULL,
    "actor_role" "Role" NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "action" "AuditAction" NOT NULL,
    "old_values" JSONB,
    "new_values" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gg_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gg_platform_settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gg_platform_settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "gg_merchants_slug_key" ON "gg_merchants"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "gg_users_email_key" ON "gg_users"("email");

-- CreateIndex
CREATE INDEX "gg_users_merchant_id_idx" ON "gg_users"("merchant_id");

-- CreateIndex
CREATE INDEX "gg_services_merchant_id_idx" ON "gg_services"("merchant_id");

-- CreateIndex
CREATE INDEX "gg_gallery_items_merchant_id_idx" ON "gg_gallery_items"("merchant_id");

-- CreateIndex
CREATE INDEX "gg_offers_merchant_id_idx" ON "gg_offers"("merchant_id");

-- CreateIndex
CREATE INDEX "gg_leads_merchant_id_status_idx" ON "gg_leads"("merchant_id", "status");

-- CreateIndex
CREATE INDEX "gg_notification_logs_merchant_id_idx" ON "gg_notification_logs"("merchant_id");

-- CreateIndex
CREATE INDEX "gg_audit_logs_merchant_id_created_at_idx" ON "gg_audit_logs"("merchant_id", "created_at");

-- CreateIndex
CREATE INDEX "gg_audit_logs_actor_user_id_idx" ON "gg_audit_logs"("actor_user_id");

-- AddForeignKey
ALTER TABLE "gg_users" ADD CONSTRAINT "gg_users_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_services" ADD CONSTRAINT "gg_services_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_gallery_items" ADD CONSTRAINT "gg_gallery_items_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_offers" ADD CONSTRAINT "gg_offers_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_leads" ADD CONSTRAINT "gg_leads_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_leads" ADD CONSTRAINT "gg_leads_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "gg_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_notification_logs" ADD CONSTRAINT "gg_notification_logs_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_notification_logs" ADD CONSTRAINT "gg_notification_logs_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "gg_leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_audit_logs" ADD CONSTRAINT "gg_audit_logs_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "gg_merchants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gg_audit_logs" ADD CONSTRAINT "gg_audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "gg_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
