"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { SkeletonList } from "@/components/ui/Skeleton";

interface Merchant { id: string; name: string; slug: string; city: string | null; isActive: boolean; createdAt: string }

export default function MerchantsPage() {
  const [merchants, setMerchants] = useState<Merchant[] | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");
  const PAGE_SIZE = 50;

  const load = useCallback(() => {
    api<{ items: Merchant[]; total: number }>(`/merchants?page=${page}&pageSize=${PAGE_SIZE}`)
      .then((r) => { setMerchants(r.items); setTotal(r.total); })
      .catch((e) => setError(e.message));
  }, [page]);
  useEffect(() => {
    let cancelled = false;
    api<{ items: Merchant[]; total: number }>(`/merchants?page=${page}&pageSize=${PAGE_SIZE}`)
      .then((r) => { if (!cancelled) { setMerchants(r.items); setTotal(r.total); } })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [page]);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(""); setCreated("");
    const form = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await api<{ merchant: Merchant; admin: { email: string } }>("/merchants", { method: "POST", body: JSON.stringify(form) });
      setCreated(`Created ${res.merchant.name} — vendor admin login: ${res.admin.email}`);
      (e.target as HTMLFormElement).reset();
      load();
    } catch (err) { setError(err instanceof Error ? err.message : "Create failed"); }
  }

  async function toggle(m: Merchant) {
    await api(`/merchants/${m.id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !m.isActive }) });
    load();
  }

  const inputCls = "mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm";
  return (
    <div>
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Merchants</h1>
      <p className="mt-1 text-neutral-600">Super admin only. Create a parlour + its vendor admin in one step.</p>

      <form onSubmit={create} className="mt-5 grid gap-3 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-medium">Parlour name<input name="name" required className={inputCls} placeholder="Glow & Grace Beauty Parlour" /></label>
        <label className="text-sm font-medium">Slug (subdomain)<input name="slug" required pattern="[a-z0-9-]+" className={inputCls} placeholder="glow-grace" /></label>
        <label className="text-sm font-medium">City<input name="city" className={inputCls} /></label>
        <label className="text-sm font-medium">Phone<input name="phone" className={inputCls} /></label>
        <label className="text-sm font-medium">Vendor admin email<input name="adminEmail" type="email" required className={inputCls} /></label>
        <label className="text-sm font-medium">Vendor admin password<input name="adminPassword" type="text" required minLength={8} className={inputCls} /></label>
        {error && <p className="text-sm text-red-700 sm:col-span-2">{error}</p>}
        {created && <p className="text-sm text-green-700 sm:col-span-2">{created}</p>}
        <button className="rounded-full bg-[#77253d] px-6 py-2.5 text-sm font-semibold text-white sm:col-span-2 sm:w-fit">Create merchant</button>
      </form>

      <div className="mt-5">
        {!merchants ? <SkeletonList rows={3} /> : (
          <div className="grid gap-3">
            {merchants.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-2xl border border-[#e7ded2] bg-white px-4 py-3">
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="text-sm text-neutral-500">{m.slug} · {m.city ?? ""} · joined {new Date(m.createdAt).toLocaleDateString("en-IN")}</p>
                </div>
                <button onClick={() => toggle(m)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${m.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                  {m.isActive ? "Active" : "Disabled"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      {total > PAGE_SIZE && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-full border px-4 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {page} of {Math.ceil(total / PAGE_SIZE)} ({total} merchants)</span>
          <button disabled={page >= Math.ceil(total / PAGE_SIZE)} onClick={() => setPage(page + 1)} className="rounded-full border px-4 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
