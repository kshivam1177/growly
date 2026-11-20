-- =====================================================================
-- Growly — 002-data-seed.sql
-- Seed data equivalent to apps/admin/prisma/seed.ts: platform settings
-- (incl. the emailBaseUrl / emailInternalAccessToken /
-- emailSenderConfigId keys, empty = unconfigured), the super admin
-- user, the "Glow & Grace Beauty Parlour" demo merchant (slug
-- glow-grace), its merchant admin, 8 services, 6 gallery items and
-- 2 offers. Tables are dumped in FK-safe order.
--
-- REQUIRED ORDER: run queries/001-create-tables.sql first, then this file.
-- Apply with:  psql -d <db> -v ON_ERROR_STOP=1 -f queries/002-data-seed.sql
--
-- SEEDED LOGINS (LOCAL DEV ONLY — rotate both passwords after first
-- login; see docs/DEV_SERVER_SETUP.md):
--   Super admin:     admin@getgrowly.local / GrowlyAdmin@123
--   Merchant admin:  demo@getgrowly.local  / GrowlyDemo@123
-- =====================================================================

-- Data for Name: gg_platform_settings; Type: TABLE DATA; Schema: public; Owner: -

COPY public.gg_platform_settings (key, value, updated_at) FROM stdin;
platformName	"Growly"	2026-11-20 03:21:20.387
supportEmail	""	2026-11-20 03:21:20.387
defaultLeadNotificationChannels	["telegram"]	2026-11-20 03:21:20.387
emailBaseUrl	""	2026-11-20 03:21:20.387
emailInternalAccessToken	""	2026-11-20 03:21:20.387
emailSenderConfigId	""	2026-11-20 03:21:20.387
\.

-- Data for Name: gg_merchants; Type: TABLE DATA; Schema: public; Owner: -

COPY public.gg_merchants (id, name, slug, tagline, about, logo_url, hero_image_url, address, city, phone, email, whatsapp_number, google_maps_url, timings_text, telegram_chat_id, telegram_enabled, is_active, template_id, theme_palette, font_pair, hero_style, animations_enabled, sections, created_at, updated_at, email_access_token, email_base_url, email_notify_enabled, email_sender_config_id) FROM stdin;
cmwoewur00001juzsxod1c1qt	Glow & Grace Beauty Parlour	glow-grace	Look good. Feel like yourself, only brighter.	Glow & Grace is a neighbourhood beauty parlour run by women, for women. From everyday grooming to full bridal transformations, we keep it honest: good products, gentle hands, and prices we tell you upfront.	\N	https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=1600&auto=format&fit=crop	Shop 12, Shree Heights, MG Road	Pune	+91 98220 12345	hello@glowgrace.example	919822012345	https://maps.google.com/?q=MG+Road+Pune	Open all days · 10:00 AM – 8:00 PM	\N	f	t	parlour-classic	rosewood	classic-serif	editorial	t	[{"key": "hero", "enabled": true}, {"key": "offers", "enabled": true}, {"key": "about", "enabled": true}, {"key": "services", "enabled": true}, {"key": "gallery", "enabled": true}, {"key": "visit", "enabled": true}]	2026-11-20 03:21:20.557	2026-11-20 03:21:20.557	\N	\N	f	\N
\.

-- Data for Name: gg_users; Type: TABLE DATA; Schema: public; Owner: -

COPY public.gg_users (id, email, name, password_hash, role, merchant_id, permissions, is_active, created_at, updated_at) FROM stdin;
cmwoewuqp0000juzsuv1m9vcp	admin@getgrowly.local	Navnit (Super Admin)	$2b$10$hSzc778LmvGD8H3vr32yXOFfXQVon/aNH0oBlHXQyYbbLQTlp2mjG	SUPER_ADMIN	\N	{}	t	2026-11-20 03:21:20.545	2026-11-20 03:21:20.545
cmwoewuuo0002juzshlox40k0	demo@getgrowly.local	Glow & Grace Owner	$2b$10$Pk0qeYUSGuuP3rpcgV0oBeK4Cj6EM5/9AlTG1j41ntKh8jcU6YGw6	MERCHANT_ADMIN	cmwoewur00001juzsxod1c1qt	{}	t	2026-11-20 03:21:20.688	2026-11-20 03:21:20.688
\.

-- Data for Name: gg_services; Type: TABLE DATA; Schema: public; Owner: -

COPY public.gg_services (id, merchant_id, name, description, price, duration_mins, category, image_url, is_active, sort_order, created_at, updated_at) FROM stdin;
cmwoewuv20003juzse9nb0uic	cmwoewur00001juzsxod1c1qt	Signature Glow Facial	Deep-cleanse, exfoliation, massage and a brightening mask for instantly fresher skin.	1499	60	Facial	\N	t	1	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv20004juzsdarwri5n	cmwoewur00001juzsxod1c1qt	Haircut + Styling	Consultation, wash, precision cut and a finish styled for your everyday look.	699	45	Hair	\N	t	2	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv20005juzsbwo2qmrt	cmwoewur00001juzsxod1c1qt	Hair Spa & Smoothening Treatment	Repair treatment for dry, frizzy hair — includes steam, mask and blow-dry.	1999	90	Hair	\N	t	3	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv20006juzsxgkr2qvc	cmwoewur00001juzsxod1c1qt	Full Bridal Package	HD makeup, hairstyling, draping, lashes and a pre-bridal glow session. Trial included.	14999	240	Bridal	\N	t	4	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv20007juzsm73r0uyv	cmwoewur00001juzsxod1c1qt	Party Makeup	Lightweight, long-stay makeup for sangeet, receptions and celebrations.	2999	75	Makeup	\N	t	5	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv20008juzs7vxxfxvw	cmwoewur00001juzsxod1c1qt	Full Body Waxing (Rica)	Gentle Rica wax for arms, legs and underarms. Less pain, no stickiness.	1299	60	Waxing	\N	t	6	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv20009juzswhoaoxdy	cmwoewur00001juzsxod1c1qt	Manicure + Pedicure	Soak, scrub, cuticle care, massage and polish of your choice.	999	60	Hands & Feet	\N	t	7	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
cmwoewuv2000ajuzs8j4rrnk0	cmwoewur00001juzsxod1c1qt	Eyebrow & Upper Lip Threading	Precise, quick threading by senior staff.	99	10	Essentials	\N	t	8	2026-11-20 03:21:20.702	2026-11-20 03:21:20.702
\.

-- Data for Name: gg_gallery_items; Type: TABLE DATA; Schema: public; Owner: -

COPY public.gg_gallery_items (id, merchant_id, image_url, caption, sort_order, created_at, updated_at) FROM stdin;
cmwoewuv7000bjuzs41ulowsg	cmwoewur00001juzsxod1c1qt	https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=1200&auto=format&fit=crop	Inside the parlour	1	2026-11-20 03:21:20.707	2026-11-20 03:21:20.707
cmwoewuv7000cjuzsu43t7lq0	cmwoewur00001juzsxod1c1qt	https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?q=80&w=1200&auto=format&fit=crop	Party makeup look	2	2026-11-20 03:21:20.707	2026-11-20 03:21:20.707
cmwoewuv7000djuzsqrer9yqy	cmwoewur00001juzsxod1c1qt	https://images.unsplash.com/photo-1605497788044-5a32c7078486?q=80&w=1200&auto=format&fit=crop	Hair styling	3	2026-11-20 03:21:20.707	2026-11-20 03:21:20.707
cmwoewuv7000ejuzs5hkfdb13	cmwoewur00001juzsxod1c1qt	https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=1200&auto=format&fit=crop	Glow facial results	4	2026-11-20 03:21:20.707	2026-11-20 03:21:20.707
cmwoewuv7000fjuzsve01j5dh	cmwoewur00001juzsxod1c1qt	https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?q=80&w=1200&auto=format&fit=crop	Bridal trials	5	2026-11-20 03:21:20.707	2026-11-20 03:21:20.707
cmwoewuv7000gjuzsg52hns67	cmwoewur00001juzsxod1c1qt	https://images.unsplash.com/photo-1526045478516-99145907023c?q=80&w=1200&auto=format&fit=crop	Relax & unwind	6	2026-11-20 03:21:20.707	2026-11-20 03:21:20.707
\.

-- Data for Name: gg_offers; Type: TABLE DATA; Schema: public; Owner: -

COPY public.gg_offers (id, merchant_id, title, description, valid_until, is_active, sort_order, created_at, updated_at) FROM stdin;
cmwoewuvb000hjuzs1qf7hi0y	cmwoewur00001juzsxod1c1qt	Festive Glow Combo — 20% off	Signature Glow Facial + Manicure + Pedicure together at 20% off this month.	\N	t	1	2026-11-20 03:21:20.711	2026-11-20 03:21:20.711
cmwoewuvb000ijuzsq884lbwz	cmwoewur00001juzsxod1c1qt	First visit? Threading is on us	Free eyebrow threading with any service above ₹999 on your first visit.	\N	t	2	2026-11-20 03:21:20.711	2026-11-20 03:21:20.711
\.
