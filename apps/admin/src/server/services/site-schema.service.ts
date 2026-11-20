import { publicRepository } from "../repositories/public.repository";
import { SCHEMA_VERSION, type SiteSchemaDocument, type SiteSection, type PreviewOverrides } from "@growly/shared";
import type { Merchant, Service, GalleryItem, Offer } from "@/generated/prisma/client";

interface SectionSetting { key: string; enabled: boolean }

/**
 * Composes the versioned JSON site schema that apps/web renders.
 * This document is the ONLY contract between backend and frontend.
 */
export class SiteSchemaService {
  /** Existence/active state for the public schema endpoint (plan step 1.3:
   *  controllers get this from the service, never the repository). */
  async getMerchantState(slug: string): Promise<{ exists: boolean; isActive: boolean }> {
    const merchant = await publicRepository.findMerchantBySlug(slug);
    return { exists: Boolean(merchant), isActive: merchant?.isActive ?? false };
  }

  async composeBySlug(slug: string, overrides?: PreviewOverrides): Promise<SiteSchemaDocument | null> {
    const merchant = await publicRepository.findMerchantBySlug(slug);
    if (!merchant) return null;
    const [services, gallery, offers] = await Promise.all([
      publicRepository.listActiveServices(merchant.id),
      publicRepository.listGallery(merchant.id),
      publicRepository.listActiveOffers(merchant.id),
    ]);
    return this.compose(merchant, services, gallery, offers, overrides);
  }

  compose(
    merchant: Merchant,
    services: Service[],
    gallery: GalleryItem[],
    offers: Offer[],
    overrides?: PreviewOverrides,
  ): SiteSchemaDocument {
    const settings = (Array.isArray(merchant.sections) ? merchant.sections : []) as unknown as SectionSetting[];
    const ordered = settings.length ? settings : [{ key: "hero", enabled: true }, { key: "offers", enabled: true }, { key: "about", enabled: true }, { key: "services", enabled: true }, { key: "gallery", enabled: true }, { key: "visit", enabled: true }];

    const liteServices = services.map((s) => ({
      id: s.id, name: s.name, description: s.description, price: s.price,
      durationMins: s.durationMins, category: s.category, imageUrl: s.imageUrl,
    }));

    // Stored→emitted mapping (plan step 2.1, documented in design §5): the
    // merchant's stored sections array is walked in stored order; each item
    // emits section(s) with consecutive `order` values and
    // id = `${type}-${order}`; the stored item's `enabled` becomes
    // `visible`. The stored `visit` item emits TWO sections — `contact`
    // then `leadForm` — both with the same `visible`.
    const sections: SiteSection[] = [];
    let order = 0;
    const nextOrder = () => order++;
    const push = (section: SiteSection) => { sections.push(section); };

    for (const setting of ordered) {
      switch (setting.key) {
        case "hero": {
          const o = nextOrder();
          push({ id: `hero-${o}`, type: "hero", visible: setting.enabled, order: o, props: {
            name: merchant.name, tagline: merchant.tagline, heroImageUrl: merchant.heroImageUrl,
            logoUrl: merchant.logoUrl, phone: merchant.phone, whatsappNumber: merchant.whatsappNumber,
            city: merchant.city,
          } });
          break;
        }
        case "offers": {
          const o = nextOrder();
          push({ id: `offers-${o}`, type: "offers", visible: setting.enabled, order: o, props: {
            offers: offers.map((x) => ({ id: x.id, title: x.title, description: x.description, validUntil: x.validUntil?.toISOString() ?? null })),
          } });
          break;
        }
        case "about": {
          const o = nextOrder();
          push({ id: `about-${o}`, type: "about", visible: setting.enabled, order: o, props: { about: merchant.about, city: merchant.city } });
          break;
        }
        case "services": {
          const o = nextOrder();
          push({ id: `services-${o}`, type: "services", visible: setting.enabled, order: o, props: { services: liteServices } });
          break;
        }
        case "gallery": {
          const o = nextOrder();
          push({ id: `gallery-${o}`, type: "gallery", visible: setting.enabled, order: o, props: {
            items: gallery.map((g) => ({ id: g.id, imageUrl: g.imageUrl, caption: g.caption })),
          } });
          break;
        }
        case "visit": {
          const oc = nextOrder();
          push({ id: `contact-${oc}`, type: "contact", visible: setting.enabled, order: oc, props: {
            address: merchant.address, city: merchant.city, phone: merchant.phone, email: merchant.email,
            timingsText: merchant.timingsText, googleMapsUrl: merchant.googleMapsUrl, whatsappNumber: merchant.whatsappNumber,
          } });
          const ol = nextOrder();
          push({ id: `leadForm-${ol}`, type: "leadForm", visible: setting.enabled, order: ol, props: { services: liteServices } });
          break;
        }
        default:
          break; // unknown merchant section keys are ignored
      }
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      merchant: {
        name: merchant.name, slug: merchant.slug, tagline: merchant.tagline, about: merchant.about,
        logoUrl: merchant.logoUrl, heroImageUrl: merchant.heroImageUrl, address: merchant.address,
        city: merchant.city, phone: merchant.phone, email: merchant.email,
        whatsappNumber: merchant.whatsappNumber, googleMapsUrl: merchant.googleMapsUrl,
        timingsText: merchant.timingsText,
      },
      templateId: overrides?.templateId ?? merchant.templateId,
      theme: {
        paletteId: overrides?.paletteId ?? merchant.themePalette,
        fontPairId: overrides?.fontPairId ?? merchant.fontPair,
        heroStyle: overrides?.heroStyle ?? merchant.heroStyle,
        animations: overrides?.animations ?? merchant.animationsEnabled,
      },
      sections,
      ...(overrides ? { preview: true } : {}),
    };
  }
}

export const siteSchemaService = new SiteSchemaService();
