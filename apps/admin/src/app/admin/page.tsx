"use client";

import { useEffect, useState } from "react";
import { api, type MeUser } from "@/components/admin/api";
import { SkeletonList } from "@/components/ui/Skeleton";

interface Lead { id: string; status: string; createdAt: string }

export default function DashboardPage() {
  const [me, setMe] = useState<MeUser | null>(null);
  const [leads, setLeads] = useState<Lead[] | null>(null);

  useEffect(() => {
    api<{ user: MeUser }>("/auth/me").then((r) => setMe(r.user)).catch(() => {});
    api<Lead[]>("/leads").then(setLeads).catch(() => setLeads([]));
  }, []);

  const newCount = leads?.filter((l) => l.status === "NEW").length ?? 0;
  return (
    <div>
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>
        {me?.role === "SUPER_ADMIN" ? "Platform overview" : "Your parlour at a glance"}
      </h1>
      <p className="mt-1 text-neutral-600">
        {me?.role === "SUPER_ADMIN"
          ? "You can see every merchant. Use the merchant picker on each page to manage one."
          : "Everything here is scoped to your parlour only."}
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#e7ded2] bg-white p-5">
          <p className="text-sm text-neutral-500">Total enquiries</p>
          <p className="mt-1 text-4xl font-semibold">{leads ? leads.length : "—"}</p>
        </div>
        <div className="rounded-3xl border border-[#e7ded2] bg-white p-5">
          <p className="text-sm text-neutral-500">New enquiries</p>
          <p className="mt-1 text-4xl font-semibold text-[#77253d]">{leads ? newCount : "—"}</p>
        </div>
        <div className="rounded-3xl border border-[#e7ded2] bg-white p-5">
          <p className="text-sm text-neutral-500">Lead alerts</p>
          <p className="mt-1 text-base font-medium">Telegram (when configured)</p>
          <p className="text-sm text-neutral-500">Set your chat ID under Site &amp; Theme.</p>
        </div>
      </div>
      {!leads && <div className="mt-6"><SkeletonList rows={3} /></div>}
    </div>
  );
}
