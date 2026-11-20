import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Local-dev seed credentials ONLY (documented in README). In production the
// known passwords are refused unless explicit seed-password env values are
// supplied (plan step 0.3) — checked before anything is written.
function seedPassword(envName: string, localDefault: string): string {
  const fromEnv = process.env[envName];
  if (process.env.NODE_ENV === "production" && !fromEnv) {
    console.error(
      `Refusing to seed in production: ${envName} is not set. ` +
      `Set ${envName} to a strong password (it becomes the seeded account's password) or run the seed outside production.`,
    );
    process.exit(1);
  }
  return fromEnv ?? localDefault;
}

const SUPER_ADMIN = { email: "admin@getgrowly.local", password: seedPassword("SEED_PASSWORD_SUPER_ADMIN", "GrowlyAdmin@123"), name: "Navnit (Super Admin)" };
const DEMO_ADMIN = { email: "demo@getgrowly.local", password: seedPassword("SEED_PASSWORD_DEMO_ADMIN", "GrowlyDemo@123"), name: "Glow & Grace Owner" };

const SECTIONS = [
  { key: "hero", enabled: true },
  { key: "offers", enabled: true },
  { key: "about", enabled: true },
  { key: "services", enabled: true },
  { key: "gallery", enabled: true },
  { key: "visit", enabled: true },
];

async function main() {
  // Platform settings: the seed is the single source of defaults (plan
  // step 4.4). maintenanceMode was removed — it was enforced nowhere.
  await prisma.platformSetting.deleteMany({ where: { key: "maintenanceMode" } });
  await prisma.platformSetting.createMany({
    data: [
      { key: "platformName", value: "Growly" },
      { key: "supportEmail", value: "" },
      { key: "defaultLeadNotificationChannels", value: ["telegram"] },
      // Platform-default email-notification config (empty = unconfigured).
      // A merchant's own email* columns override these when all three are
      // set on the merchant. See notifications/email.channel.ts.
      { key: "emailBaseUrl", value: "" },
      { key: "emailInternalAccessToken", value: "" },
      { key: "emailSenderConfigId", value: "" },
    ],
    skipDuplicates: true,
  });

  await prisma.user.upsert({
    where: { email: SUPER_ADMIN.email },
    update: {},
    create: {
      email: SUPER_ADMIN.email, name: SUPER_ADMIN.name,
      passwordHash: await bcrypt.hash(SUPER_ADMIN.password, 10),
      role: "SUPER_ADMIN", merchantId: null, permissions: [],
    },
  });

  const merchant = await prisma.merchant.upsert({
    where: { slug: "glow-grace" },
    update: {},
    create: {
      name: "Glow & Grace Beauty Parlour",
      slug: "glow-grace",
      tagline: "Look good. Feel like yourself, only brighter.",
      about:
        "Glow & Grace is a neighbourhood beauty parlour run by women, for women. " +
        "From everyday grooming to full bridal transformations, we keep it honest: " +
        "good products, gentle hands, and prices we tell you upfront.",
      heroImageUrl: "https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=1600&auto=format&fit=crop",
      address: "Shop 12, Shree Heights, MG Road",
      city: "Pune",
      phone: "+91 98220 12345",
      email: "hello@glowgrace.example",
      whatsappNumber: "919822012345",
      googleMapsUrl: "https://maps.google.com/?q=MG+Road+Pune",
      timingsText: "Open all days · 10:00 AM – 8:00 PM",
      telegramEnabled: false,
      templateId: "parlour-classic",
      themePalette: "rosewood",
      fontPair: "classic-serif",
      heroStyle: "editorial",
      animationsEnabled: true,
      sections: SECTIONS,
    },
  });

  await prisma.user.upsert({
    where: { email: DEMO_ADMIN.email },
    update: {},
    create: {
      email: DEMO_ADMIN.email, name: DEMO_ADMIN.name,
      passwordHash: await bcrypt.hash(DEMO_ADMIN.password, 10),
      role: "MERCHANT_ADMIN", merchantId: merchant.id, permissions: [],
    },
  });

  const existingServices = await prisma.service.count({ where: { merchantId: merchant.id } });
  if (existingServices === 0) {
    await prisma.service.createMany({
      data: [
        { merchantId: merchant.id, name: "Signature Glow Facial", description: "Deep-cleanse, exfoliation, massage and a brightening mask for instantly fresher skin.", price: 1499, durationMins: 60, category: "Facial", sortOrder: 1 },
        { merchantId: merchant.id, name: "Haircut + Styling", description: "Consultation, wash, precision cut and a finish styled for your everyday look.", price: 699, durationMins: 45, category: "Hair", sortOrder: 2 },
        { merchantId: merchant.id, name: "Hair Spa & Smoothening Treatment", description: "Repair treatment for dry, frizzy hair — includes steam, mask and blow-dry.", price: 1999, durationMins: 90, category: "Hair", sortOrder: 3 },
        { merchantId: merchant.id, name: "Full Bridal Package", description: "HD makeup, hairstyling, draping, lashes and a pre-bridal glow session. Trial included.", price: 14999, durationMins: 240, category: "Bridal", sortOrder: 4 },
        { merchantId: merchant.id, name: "Party Makeup", description: "Lightweight, long-stay makeup for sangeet, receptions and celebrations.", price: 2999, durationMins: 75, category: "Makeup", sortOrder: 5 },
        { merchantId: merchant.id, name: "Full Body Waxing (Rica)", description: "Gentle Rica wax for arms, legs and underarms. Less pain, no stickiness.", price: 1299, durationMins: 60, category: "Waxing", sortOrder: 6 },
        { merchantId: merchant.id, name: "Manicure + Pedicure", description: "Soak, scrub, cuticle care, massage and polish of your choice.", price: 999, durationMins: 60, category: "Hands & Feet", sortOrder: 7 },
        { merchantId: merchant.id, name: "Eyebrow & Upper Lip Threading", description: "Precise, quick threading by senior staff.", price: 99, durationMins: 10, category: "Essentials", sortOrder: 8 },
      ],
    });
    await prisma.galleryItem.createMany({
      data: [
        { merchantId: merchant.id, imageUrl: "https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=1200&auto=format&fit=crop", caption: "Inside the parlour", sortOrder: 1 },
        { merchantId: merchant.id, imageUrl: "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?q=80&w=1200&auto=format&fit=crop", caption: "Party makeup look", sortOrder: 2 },
        { merchantId: merchant.id, imageUrl: "https://images.unsplash.com/photo-1605497788044-5a32c7078486?q=80&w=1200&auto=format&fit=crop", caption: "Hair styling", sortOrder: 3 },
        { merchantId: merchant.id, imageUrl: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=1200&auto=format&fit=crop", caption: "Glow facial results", sortOrder: 4 },
        { merchantId: merchant.id, imageUrl: "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?q=80&w=1200&auto=format&fit=crop", caption: "Bridal trials", sortOrder: 5 },
        { merchantId: merchant.id, imageUrl: "https://images.unsplash.com/photo-1526045478516-99145907023c?q=80&w=1200&auto=format&fit=crop", caption: "Relax & unwind", sortOrder: 6 },
      ],
    });
    await prisma.offer.createMany({
      data: [
        { merchantId: merchant.id, title: "Festive Glow Combo — 20% off", description: "Signature Glow Facial + Manicure + Pedicure together at 20% off this month.", sortOrder: 1 },
        { merchantId: merchant.id, title: "First visit? Threading is on us", description: "Free eyebrow threading with any service above ₹999 on your first visit.", sortOrder: 2 },
      ],
    });
  }

  console.log("Seed complete:", { superAdmin: SUPER_ADMIN.email, demoAdmin: DEMO_ADMIN.email, merchant: merchant.slug });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
