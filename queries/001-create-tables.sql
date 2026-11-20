-- =====================================================================
-- Growly — 001-create-tables.sql
-- Complete DDL for the Growly schema: all gg_ tables, enums, indexes
-- and foreign keys (PostgreSQL, public schema).
--
-- PURPOSE: fresh-creation alternative to `prisma migrate deploy`.
-- Use ONE bootstrap path or the other, never both on the same database:
--   * Prisma path:  npm run db:migrate   (applies prisma/migrations/)
--   * SQL path:     psql -d <db> -f queries/001-create-tables.sql
--                   psql -d <db> -f queries/002-data-seed.sql
-- (The _prisma_migrations bookkeeping table is intentionally excluded;
-- a database created from these files is not tracked by Prisma.)
--
-- REQUIRED ORDER: run this file (001) first, then 002-data-seed.sql.
-- Generated from the live migrated + seeded database (pg_dump
-- --schema-only) and cleaned of pg_dump session noise.
-- =====================================================================

-- Name: AuditAction; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public."AuditAction" AS ENUM (
    'CREATE',
    'UPDATE',
    'DELETE',
    'LOGIN',
    'STATUS_CHANGE'
);

-- Name: LeadStatus; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public."LeadStatus" AS ENUM (
    'NEW',
    'CONTACTED',
    'BOOKED',
    'DONE',
    'LOST'
);

-- Name: NotificationStatus; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public."NotificationStatus" AS ENUM (
    'SENT',
    'FAILED',
    'SKIPPED'
);

-- Name: Role; Type: TYPE; Schema: public; Owner: -

CREATE TYPE public."Role" AS ENUM (
    'SUPER_ADMIN',
    'MERCHANT_ADMIN',
    'MERCHANT_STAFF'
);

-- Name: gg_audit_logs; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_audit_logs (
    id text NOT NULL,
    merchant_id text,
    actor_user_id text,
    actor_role public."Role" NOT NULL,
    entity_type text NOT NULL,
    entity_id text,
    action public."AuditAction" NOT NULL,
    old_values jsonb,
    new_values jsonb,
    ip_address text,
    user_agent text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    actor_email text
);

-- Name: gg_gallery_items; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_gallery_items (
    id text NOT NULL,
    merchant_id text NOT NULL,
    image_url text NOT NULL,
    caption text,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);

-- Name: gg_leads; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_leads (
    id text NOT NULL,
    merchant_id text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL,
    service_id text,
    preferred_datetime timestamp(3) without time zone,
    message text,
    status public."LeadStatus" DEFAULT 'NEW'::public."LeadStatus" NOT NULL,
    source text DEFAULT 'website'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);

-- Name: gg_merchants; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_merchants (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    tagline text,
    about text,
    logo_url text,
    hero_image_url text,
    address text,
    city text,
    phone text,
    email text,
    whatsapp_number text,
    google_maps_url text,
    timings_text text,
    telegram_chat_id text,
    telegram_enabled boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    template_id text DEFAULT 'parlour-classic'::text NOT NULL,
    theme_palette text DEFAULT 'rosewood'::text NOT NULL,
    font_pair text DEFAULT 'classic-serif'::text NOT NULL,
    hero_style text DEFAULT 'editorial'::text NOT NULL,
    animations_enabled boolean DEFAULT true NOT NULL,
    sections jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    email_access_token text,
    email_base_url text,
    email_notify_enabled boolean DEFAULT false NOT NULL,
    email_sender_config_id text
);

-- Name: gg_notification_logs; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_notification_logs (
    id text NOT NULL,
    merchant_id text NOT NULL,
    lead_id text,
    channel text NOT NULL,
    status public."NotificationStatus" NOT NULL,
    detail text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Name: gg_offers; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_offers (
    id text NOT NULL,
    merchant_id text NOT NULL,
    title text NOT NULL,
    description text,
    valid_until timestamp(3) without time zone,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);

-- Name: gg_platform_settings; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_platform_settings (
    key text NOT NULL,
    value jsonb NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);

-- Name: gg_services; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_services (
    id text NOT NULL,
    merchant_id text NOT NULL,
    name text NOT NULL,
    description text,
    price integer NOT NULL,
    duration_mins integer,
    category text,
    image_url text,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);

-- Name: gg_users; Type: TABLE; Schema: public; Owner: -

CREATE TABLE public.gg_users (
    id text NOT NULL,
    email text NOT NULL,
    name text,
    password_hash text NOT NULL,
    role public."Role" NOT NULL,
    merchant_id text,
    permissions text[] DEFAULT ARRAY[]::text[],
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);

-- Name: gg_audit_logs gg_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_audit_logs
    ADD CONSTRAINT gg_audit_logs_pkey PRIMARY KEY (id);

-- Name: gg_gallery_items gg_gallery_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_gallery_items
    ADD CONSTRAINT gg_gallery_items_pkey PRIMARY KEY (id);

-- Name: gg_leads gg_leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_leads
    ADD CONSTRAINT gg_leads_pkey PRIMARY KEY (id);

-- Name: gg_merchants gg_merchants_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_merchants
    ADD CONSTRAINT gg_merchants_pkey PRIMARY KEY (id);

-- Name: gg_notification_logs gg_notification_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_notification_logs
    ADD CONSTRAINT gg_notification_logs_pkey PRIMARY KEY (id);

-- Name: gg_offers gg_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_offers
    ADD CONSTRAINT gg_offers_pkey PRIMARY KEY (id);

-- Name: gg_platform_settings gg_platform_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_platform_settings
    ADD CONSTRAINT gg_platform_settings_pkey PRIMARY KEY (key);

-- Name: gg_services gg_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_services
    ADD CONSTRAINT gg_services_pkey PRIMARY KEY (id);

-- Name: gg_users gg_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_users
    ADD CONSTRAINT gg_users_pkey PRIMARY KEY (id);

-- Name: gg_audit_logs_actor_user_id_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_audit_logs_actor_user_id_idx ON public.gg_audit_logs USING btree (actor_user_id);

-- Name: gg_audit_logs_merchant_id_created_at_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_audit_logs_merchant_id_created_at_idx ON public.gg_audit_logs USING btree (merchant_id, created_at);

-- Name: gg_gallery_items_merchant_id_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_gallery_items_merchant_id_idx ON public.gg_gallery_items USING btree (merchant_id);

-- Name: gg_leads_merchant_id_status_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_leads_merchant_id_status_idx ON public.gg_leads USING btree (merchant_id, status);

-- Name: gg_merchants_slug_key; Type: INDEX; Schema: public; Owner: -

CREATE UNIQUE INDEX gg_merchants_slug_key ON public.gg_merchants USING btree (slug);

-- Name: gg_notification_logs_merchant_id_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_notification_logs_merchant_id_idx ON public.gg_notification_logs USING btree (merchant_id);

-- Name: gg_offers_merchant_id_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_offers_merchant_id_idx ON public.gg_offers USING btree (merchant_id);

-- Name: gg_services_merchant_id_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_services_merchant_id_idx ON public.gg_services USING btree (merchant_id);

-- Name: gg_users_email_key; Type: INDEX; Schema: public; Owner: -

CREATE UNIQUE INDEX gg_users_email_key ON public.gg_users USING btree (email);

-- Name: gg_users_merchant_id_idx; Type: INDEX; Schema: public; Owner: -

CREATE INDEX gg_users_merchant_id_idx ON public.gg_users USING btree (merchant_id);

-- Name: gg_audit_logs gg_audit_logs_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_audit_logs
    ADD CONSTRAINT gg_audit_logs_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.gg_users(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- Name: gg_audit_logs gg_audit_logs_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_audit_logs
    ADD CONSTRAINT gg_audit_logs_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- Name: gg_gallery_items gg_gallery_items_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_gallery_items
    ADD CONSTRAINT gg_gallery_items_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE CASCADE;

-- Name: gg_leads gg_leads_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_leads
    ADD CONSTRAINT gg_leads_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE CASCADE;

-- Name: gg_leads gg_leads_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_leads
    ADD CONSTRAINT gg_leads_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.gg_services(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- Name: gg_notification_logs gg_notification_logs_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_notification_logs
    ADD CONSTRAINT gg_notification_logs_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.gg_leads(id) ON UPDATE CASCADE ON DELETE SET NULL;

-- Name: gg_notification_logs gg_notification_logs_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_notification_logs
    ADD CONSTRAINT gg_notification_logs_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE CASCADE;

-- Name: gg_offers gg_offers_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_offers
    ADD CONSTRAINT gg_offers_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE CASCADE;

-- Name: gg_services gg_services_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_services
    ADD CONSTRAINT gg_services_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE CASCADE;

-- Name: gg_users gg_users_merchant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -

ALTER TABLE ONLY public.gg_users
    ADD CONSTRAINT gg_users_merchant_id_fkey FOREIGN KEY (merchant_id) REFERENCES public.gg_merchants(id) ON UPDATE CASCADE ON DELETE CASCADE;
