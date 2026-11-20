import Link from "next/link";

export default function WebHomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#a5813f]">Growly Sites</p>
      <h1 className="mt-4 text-5xl font-semibold leading-[1.05]" style={{ fontFamily: "var(--font-fraunces)" }}>
        Every parlour, its own little corner of the internet.
      </h1>
      <p className="mt-5 max-w-xl text-lg text-neutral-600">
        This app renders merchant websites from Growly&apos;s site-schema API.
        In production each parlour lives on its own subdomain, e.g. glow-grace.getgrowly.in.
      </p>
      <div className="mt-8">
        <Link href="/site/glow-grace" className="rounded-full bg-[#232328] px-6 py-3 text-sm font-semibold text-[#f3ead8]">
          Open the demo parlour — Glow &amp; Grace
        </Link>
      </div>
    </main>
  );
}
