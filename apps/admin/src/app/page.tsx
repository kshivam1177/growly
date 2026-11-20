import Link from "next/link";
import { APP_CONFIG } from "@/config";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#a5813f]">{APP_CONFIG.name} — Admin & API</p>
      <h1 className="mt-4 text-5xl font-semibold leading-[1.05]" style={{ fontFamily: "var(--font-fraunces)" }}>
        The control room for parlour websites.
      </h1>
      <p className="mt-5 max-w-xl text-lg text-neutral-600">
        This app runs the Growly backend, the versioned /api/v1 API and the RBAC
        admin portal. Customer-facing parlour sites are rendered by the separate
        web app from the site-schema API.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/login" className="rounded-full bg-[#232328] px-6 py-3 text-sm font-semibold text-[#f3ead8]">
          Admin login
        </Link>
        <a href={`${env.WEB_APP_URL}/site/glow-grace`} className="rounded-full border border-neutral-300 px-6 py-3 text-sm font-semibold">
          View demo parlour site (web app)
        </a>
      </div>
    </main>
  );
}
