"use client";

import { useEffect, useState } from "react";
import { api, useMerchantSelection, type MeUser } from "./api";

export interface MerchantLite { id: string; name: string; slug: string; isActive: boolean }

/** For super admins: choose which merchant the page is managing.
 *  Merchant admins never see this — their scope is fixed by their JWT. */
export function MerchantPicker({ onChange }: { onChange: (merchantId: string | null) => void }) {
  const [me, setMe] = useState<MeUser | null>(null);
  const [merchants, setMerchants] = useState<MerchantLite[]>([]);
  const [selected, setSelected] = useState<string>("");
  const selection = useMerchantSelection();

  useEffect(() => {
    api<{ user: MeUser }>("/auth/me").then(async (r) => {
      setMe(r.user);
      if (r.user.role === "SUPER_ADMIN") {
        const list = (await api<{ items: MerchantLite[] }>("/merchants?pageSize=200")).items;
        setMerchants(list);
        const initial = selection.get() && list.some((m) => m.id === selection.get()) ? selection.get()! : list[0]?.id ?? "";
        setSelected(initial);
        onChange(initial || null);
      } else {
        onChange(null); // merchant admin: API scopes by JWT, no id needed
      }
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!me || me.role !== "SUPER_ADMIN") return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <label className="text-sm font-medium" htmlFor="merchant-picker">Managing merchant:</label>
      <select id="merchant-picker" value={selected}
        onChange={(e) => { setSelected(e.target.value); selection.set(e.target.value); onChange(e.target.value); }}
        className="rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm">
        {merchants.map((m) => (
          <option key={m.id} value={m.id}>{m.name} ({m.slug}){m.isActive ? "" : " — disabled"}</option>
        ))}
      </select>
    </div>
  );
}

export function merchantQuery(merchantId: string | null): string {
  return merchantId ? `?merchantId=${encodeURIComponent(merchantId)}` : "";
}
