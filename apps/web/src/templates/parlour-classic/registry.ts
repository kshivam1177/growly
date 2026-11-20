import type { ComponentType } from "react";
import type { SiteSection } from "@growly/shared";
import {
  HeroSection, OffersSection, AboutSection, ServicesSection, GallerySection,
  TestimonialsSection, ContactSection, LeadFormSection,
} from "./sections";

/**
 * COMPONENT REGISTRY: (templateId, sectionType) → component.
 * Adding a template = new folder + new registry entry. Unknown templates or
 * section types render nothing (graceful). See docs/agent-skills/add-a-template.md.
 */
export type SectionComponent = ComponentType<{ section: SiteSection; slug: string }>;

const parlourClassic: Record<string, SectionComponent> = {
  hero: HeroSection,
  offers: OffersSection,
  about: AboutSection,
  services: ServicesSection,
  gallery: GallerySection,
  testimonials: TestimonialsSection,
  contact: ContactSection,
  leadForm: LeadFormSection,
};

export const TEMPLATE_REGISTRIES: Record<string, Record<string, SectionComponent>> = {
  "parlour-classic": parlourClassic,
};

export function resolveSectionComponent(templateId: string, sectionType: string): SectionComponent | null {
  return TEMPLATE_REGISTRIES[templateId]?.[sectionType] ?? null;
}
