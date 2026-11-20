import type { CSSProperties } from "react";
import { getPalette, getFontPair, type SiteSchemaDocument } from "@growly/shared";
import { resolveSectionComponent } from "./parlour-classic/registry";

/** Renders a schema document: applies theme tokens as CSS variables, then
 *  renders visible sections in schema order through the registry. */
export function SiteRenderer({ doc }: { doc: SiteSchemaDocument }) {
  const palette = getPalette(doc.theme.paletteId);
  const pair = getFontPair(doc.theme.fontPairId);
  const vars = {
    "--bg": palette.bg, "--surface": palette.surface, "--ink": palette.ink,
    "--muted": palette.muted, "--primary": palette.primary,
    "--primary-ink": palette.primaryInk, "--accent": palette.accent, "--line": palette.line,
    "--font-display": pair.displayVar, "--font-body": pair.bodyVar,
  } as CSSProperties;

  const sections = [...doc.sections].filter((s) => s.visible).sort((a, b) => a.order - b.order);
  const whatsapp = doc.merchant.whatsappNumber;

  return (
    <div style={{ ...vars, background: "var(--bg)", color: "var(--ink)", fontFamily: "var(--font-body)" }}
      className={doc.theme.animations ? "" : "anim-off"}>
      {doc.preview && (
        <div className="bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-amber-950">
          Draft preview — this look is not live yet
        </div>
      )}
      <main>
        {sections.map((section) => {
          const Component = resolveSectionComponent(doc.templateId, section.type);
          if (!Component) return null; // unknown section type: skip gracefully
          return <Component key={section.id} section={section} slug={doc.merchant.slug} />;
        })}
      </main>
      <footer className="border-t px-5 py-8 text-center text-sm" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
        <p className="font-semibold" style={{ color: "var(--ink)", fontFamily: "var(--font-display)" }}>{doc.merchant.name}</p>
        <p className="mt-1">Powered by Growly</p>
      </footer>
      {whatsapp && (
        <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition hover:scale-105"
          style={{ background: "#25D366" }}>
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-white" aria-hidden="true">
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91A9.87 9.87 0 0 0 12.04 2m0 18.03h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.2 8.2 0 0 1 8.24 8.24c0 4.54-3.7 8.24-8.25 8.24m4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.22-.08-.37-.12-.53.13-.16.24-.62.76-.76.94-.14.17-.28.19-.53.06-.25-.12-1.05-.38-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.28.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.13-.53-1.29-.74-1.78-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.25-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.6.19 1.13.16 1.56.1.48-.07 1.47-.6 1.81-1.19.35-.6.35-1.1.25-1.21-.1-.1-.23-.16-.48-.28" />
          </svg>
        </a>
      )}
    </div>
  );
}
