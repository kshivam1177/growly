import type { Metadata } from "next";
import { fetchSiteSchema } from "@/lib/schema";
import { SiteRenderer } from "@/templates/SiteRenderer";

export const dynamic = "force-dynamic";

interface Params { slug: string }
interface Search { preview?: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const doc = await fetchSiteSchema(slug);
  if (!doc) return { title: "Site unavailable" };
  return {
    title: doc.merchant.tagline ? `${doc.merchant.name} — ${doc.merchant.tagline}` : doc.merchant.name,
    description: doc.merchant.about ?? undefined,
  };
}

export default async function SitePage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const doc = await fetchSiteSchema(slug, preview);

  if (!doc) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="text-5xl">🌸</p>
          <h1 className="mt-4 text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>This site is taking a short break</h1>
          <p className="mt-3 text-neutral-600">
            We could not load this parlour&apos;s page just now. Please try again in a few minutes,
            or call the parlour directly if you have their number.
          </p>
        </div>
      </main>
    );
  }

  return <SiteRenderer doc={doc} />;
}
