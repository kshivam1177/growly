"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type MeUser } from "./api";
import { Skeleton } from "@/components/ui/Skeleton";

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/settings", label: "Site & Theme" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/offers", label: "Offers" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/preview", label: "Site Preview" },
  { href: "/admin/audit", label: "Audit Log" },
];
const SUPER_NAV = [
  { href: "/admin/merchants", label: "Merchants" },
  { href: "/admin/platform", label: "Platform Settings" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<MeUser | null>(null);

  useEffect(() => {
    if (pathname === "/admin/login") return;
    api<{ user: MeUser }>("/auth/me").then((r) => setMe(r.user)).catch(() => router.push("/admin/login"));
  }, [pathname, router]);

  if (pathname === "/admin/login") return <>{children}</>;
  if (!me) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <Skeleton className="h-10 w-48" />
        <div className="mt-6"><Skeleton className="h-64 w-full" /></div>
      </div>
    );
  }

  const nav = me.role === "SUPER_ADMIN" ? [...NAV, ...SUPER_NAV] : NAV;
  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#221d1a]">
      <header className="border-b border-[#e7ded2] bg-[#fffdf9]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/admin" className="text-lg font-bold tracking-tight" style={{ fontFamily: "var(--font-fraunces)" }}>
            Growly Admin
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-neutral-500">{me.email}</span>
            <span className="rounded-full bg-[#232328] px-2.5 py-1 text-xs font-semibold text-[#f3ead8]">
              {me.role === "SUPER_ADMIN" ? "Super Admin" : "Merchant Admin"}
            </span>
            <button
              className="text-sm font-medium underline underline-offset-4"
              onClick={async () => { await api("/auth/logout", { method: "POST" }); router.push("/admin/login"); }}
            >
              Log out
            </button>
          </div>
        </div>
        <nav className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {nav.map((item) => (
            <Link key={item.href} href={item.href}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${pathname === item.href ? "bg-[#77253d] text-white" : "text-neutral-600 hover:bg-[#f1e9dd]"}`}>
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
