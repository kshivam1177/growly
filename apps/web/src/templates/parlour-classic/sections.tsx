import Image from "next/image";
import type { SiteSection } from "@growly/shared";
import { LeadForm } from "./LeadForm";

/** Section components for the "parlour-classic" template. Each receives the
 *  schema section (props resolved by the backend) + merchant slug. */

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export function HeroSection({ section }: { section: SiteSection }) {
  if (section.type !== "hero") return null;
  const p = section.props;
  return (
    <header className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pb-16 pt-14 md:grid-cols-2 md:pt-20">
      <div className="anim-rise">
        <p className="text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: "var(--accent)" }}>
          Beauty Parlour{p.city ? ` · ${p.city}` : ""}
        </p>
        <h1 className="mt-4 text-5xl font-semibold leading-[1.04] md:text-6xl" style={{ fontFamily: "var(--font-display)" }}>
          {p.name}
        </h1>
        {p.tagline && <p className="mt-5 max-w-md text-lg" style={{ color: "var(--muted)" }}>{p.tagline}</p>}
        <div className="mt-8 flex flex-wrap gap-3 anim-rise anim-rise-1">
          <a href="#book" className="rounded-full px-7 py-3.5 text-sm font-semibold" style={{ background: "var(--primary)", color: "var(--primary-ink)" }}>
            Book an appointment
          </a>
          {p.phone && (
            <a href={`tel:${p.phone}`} className="rounded-full border px-7 py-3.5 text-sm font-semibold" style={{ borderColor: "var(--line)" }}>
              Call us
            </a>
          )}
        </div>
      </div>
      <div className="anim-rise anim-rise-2">
        {p.heroImageUrl ? (
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] md:aspect-[5/6]">
            <Image src={p.heroImageUrl} alt={p.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" priority />
          </div>
        ) : (
          <div className="flex aspect-[4/5] items-center justify-center rounded-[2rem]" style={{ background: "var(--surface)" }}>
            <span className="text-6xl">🌸</span>
          </div>
        )}
      </div>
    </header>
  );
}

export function OffersSection({ section }: { section: SiteSection }) {
  if (section.type !== "offers") return null;
  const offers = section.props.offers;
  if (!offers.length) return null;
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pb-4">
      <div className="grid gap-3 md:grid-cols-2">
        {offers.map((o) => (
          <article key={o.id} className="rounded-3xl p-6 anim-rise" style={{ background: "var(--primary)", color: "var(--primary-ink)" }}>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] opacity-80">Offer</p>
            <h3 className="mt-2 text-2xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>{o.title}</h3>
            {o.description && <p className="mt-2 text-sm opacity-90">{o.description}</p>}
            {o.validUntil && <p className="mt-3 text-xs opacity-75">Valid until {new Date(o.validUntil).toLocaleDateString("en-IN")}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

export function AboutSection({ section }: { section: SiteSection }) {
  if (section.type !== "about") return null;
  const p = section.props;
  if (!p.about) return null;
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-14 text-center">
      <h2 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>About us</h2>
      <p className="mt-4 leading-relaxed" style={{ color: "var(--muted)" }}>{p.about}</p>
    </section>
  );
}

export function ServicesSection({ section }: { section: SiteSection }) {
  if (section.type !== "services") return null;
  const services = section.props.services;
  if (!services.length) return null;
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-14">
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-3xl font-semibold md:text-4xl" style={{ fontFamily: "var(--font-display)" }}>Services &amp; prices</h2>
        <p className="hidden text-sm md:block" style={{ color: "var(--muted)" }}>Honest prices, told upfront.</p>
      </div>
      <div className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
        {services.map((s) => (
          <article key={s.id} className="border-b pb-5" style={{ borderColor: "var(--line)" }}>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-lg font-semibold">{s.name}</h3>
              <p className="whitespace-nowrap text-lg font-semibold" style={{ color: "var(--primary)" }}>{inr(s.price)}</p>
            </div>
            {s.description && <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{s.description}</p>}
            <p className="mt-1 text-xs uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              {[s.category, s.durationMins ? `${s.durationMins} mins` : null].filter(Boolean).join(" · ")}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GallerySection({ section }: { section: SiteSection }) {
  if (section.type !== "gallery") return null;
  const items = section.props.items;
  if (!items.length) return null;
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-14">
      <h2 className="text-3xl font-semibold md:text-4xl" style={{ fontFamily: "var(--font-display)" }}>Gallery</h2>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
        {items.map((g, i) => (
          <figure key={g.id} className={`relative overflow-hidden rounded-3xl ${i === 0 ? "col-span-2 aspect-[2/1] md:col-span-1 md:aspect-auto md:row-span-2 md:h-full" : "aspect-square"}`}>
            <Image src={g.imageUrl} alt={g.caption ?? "Gallery image"} fill className="object-cover" sizes="(max-width: 768px) 50vw, 33vw" />
            {g.caption && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-black/45 px-4 py-2 text-sm text-white">{g.caption}</figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}

export function TestimonialsSection({ section }: { section: SiteSection }) {
  if (section.type !== "testimonials") return null;
  const quotes = section.props.quotes;
  if (!quotes.length) return null;
  return (
    <section className="mx-auto w-full max-w-4xl px-5 py-14 text-center">
      <h2 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>Kind words</h2>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {quotes.map((q, i) => (
          <blockquote key={i} className="rounded-3xl p-6 text-left" style={{ background: "var(--surface)" }}>
            <p className="leading-relaxed">“{q.text}”</p>
            {q.author && <cite className="mt-3 block text-sm not-italic" style={{ color: "var(--muted)" }}>— {q.author}</cite>}
          </blockquote>
        ))}
      </div>
    </section>
  );
}

export function ContactSection({ section }: { section: SiteSection }) {
  if (section.type !== "contact") return null;
  const p = section.props;
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-14">
      <div className="grid gap-8 rounded-[2rem] p-8 md:grid-cols-3" style={{ background: "var(--surface)" }}>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--accent)" }}>Visit us</h3>
          <p className="mt-3 leading-relaxed">{p.address}{p.city ? <>,<br />{p.city}</> : null}</p>
          {p.googleMapsUrl && <a className="mt-2 inline-block text-sm font-semibold underline underline-offset-4" href={p.googleMapsUrl} target="_blank" rel="noreferrer">Get directions</a>}
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--accent)" }}>Timings</h3>
          <p className="mt-3 leading-relaxed">{p.timingsText ?? "Open all days"}</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: "var(--accent)" }}>Contact</h3>
          <p className="mt-3 leading-relaxed">
            {p.phone && <a href={`tel:${p.phone}`} className="block">{p.phone}</a>}
            {p.email && <a href={`mailto:${p.email}`} className="block">{p.email}</a>}
          </p>
        </div>
      </div>
    </section>
  );
}

export function LeadFormSection({ section, slug }: { section: SiteSection; slug: string }) {
  if (section.type !== "leadForm") return null;
  const services = section.props.services;
  return (
    <section id="book" className="mx-auto w-full max-w-2xl px-5 pb-20 pt-4">
      <h2 className="text-center text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>Book / Ask us anything</h2>
      <p className="mt-2 text-center text-sm" style={{ color: "var(--muted)" }}>Send an enquiry — we reply on call or WhatsApp, usually within the hour.</p>
      <div className="mt-8"><LeadForm slug={slug} services={services} /></div>
    </section>
  );
}
