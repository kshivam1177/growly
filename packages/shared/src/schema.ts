/**
 * THE SITE SCHEMA CONTRACT between apps/admin (producer) and apps/web
 * (renderer). Versioned: bump SCHEMA_VERSION on breaking changes.
 *
 * Tolerance rule (plan step 2.2): an older web app tolerates newer *section
 * types* (unknown types are skipped at render), but it does NOT tolerate a
 * higher `schemaVersion` — a document whose schemaVersion exceeds the
 * SCHEMA_VERSION the web app was built with is treated as a failed fetch
 * (last-known-good fallback, or the unavailable page).
 */
export const SCHEMA_VERSION = 1;

export type SectionType =
  | "hero"
  | "offers"
  | "about"
  | "services"
  | "gallery"
  | "testimonials"
  | "contact"
  | "leadForm";

export interface SchemaMerchant {
  name: string;
  slug: string;
  tagline: string | null;
  about: string | null;
  logoUrl: string | null;
  heroImageUrl: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  whatsappNumber: string | null;
  googleMapsUrl: string | null;
  timingsText: string | null;
}

export interface SchemaService {
  id: string;
  name: string;
  description: string | null;
  price: number; // INR
  durationMins: number | null;
  category: string | null;
  imageUrl: string | null;
}

export interface SchemaGalleryItem { id: string; imageUrl: string; caption: string | null }
export interface SchemaOffer { id: string; title: string; description: string | null; validUntil: string | null }

/* Per-section props (plan step 2.1) — the exact shapes the backend composer
 * emits, one interface per section type. `SiteSection` is a discriminated
 * union over `type`, so consumers narrow on `section.type` and get typed
 * props with no casts. */
export interface HeroProps {
  name: string;
  tagline: string | null;
  heroImageUrl: string | null;
  logoUrl: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  city: string | null;
}
export interface OffersProps { offers: SchemaOffer[] }
export interface AboutProps { about: string | null; city: string | null }
export interface ServicesProps { services: SchemaService[] }
export interface GalleryProps { items: SchemaGalleryItem[] }
/** Reserved (decision D5(b)): the type is part of the contract but no
 *  backend producer emits it in the MVP — there is no testimonials data
 *  source. Documented as reserved-with-no-producer in the design (§5). */
export interface TestimonialsProps { quotes: { text: string; author?: string }[] }
export interface ContactProps {
  address: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  timingsText: string | null;
  googleMapsUrl: string | null;
  whatsappNumber: string | null;
}
export interface LeadFormProps { services: SchemaService[] }

interface SectionBase {
  id: string;
  visible: boolean;
  order: number;
}

export type SiteSection =
  | (SectionBase & { type: "hero"; props: HeroProps })
  | (SectionBase & { type: "offers"; props: OffersProps })
  | (SectionBase & { type: "about"; props: AboutProps })
  | (SectionBase & { type: "services"; props: ServicesProps })
  | (SectionBase & { type: "gallery"; props: GalleryProps })
  | (SectionBase & { type: "testimonials"; props: TestimonialsProps })
  | (SectionBase & { type: "contact"; props: ContactProps })
  | (SectionBase & { type: "leadForm"; props: LeadFormProps });

export interface SiteSchemaDocument {
  schemaVersion: number;
  merchant: SchemaMerchant;
  templateId: string;
  theme: {
    paletteId: string;
    fontPairId: string;
    heroStyle: string;
    animations: boolean;
  };
  sections: SiteSection[];
  /** Present only on draft preview responses. */
  preview?: boolean;
}

/** Draft overrides a preview token can carry (unsaved admin changes). */
export interface PreviewOverrides {
  templateId?: string;
  paletteId?: string;
  fontPairId?: string;
  heroStyle?: string;
  animations?: boolean;
}
