"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { MerchantPicker, merchantQuery } from "@/components/admin/MerchantPicker";
import { SkeletonList } from "@/components/ui/Skeleton";

interface AuditRow {
  id: string; entityType: string; entityId: string | null; action: string; actorRole: string;
  actorEmail?: string | null;
  createdAt: string; actor?: { email: string } | null; merchant?: { name: string } | null;
  newValues: unknown;
}

interface Paginated<T> { items: T[]; total: number; page: number; pageSize: number }

export default function AuditPage() {
  const [merchantId, setMerchantId] = useState<string | null | undefined>(undefined);
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 50;

  const fetchRows = useCallback(async (): Promise<Paginated<AuditRow> | null> => {
    if (merchantId === undefined) return null;
    const sep = merchantId ? "&" : "?";
    return api<Paginated<AuditRow>>(`/audit-logs${merchantQuery(merchantId)}${sep}page=${page}&pageSize=${PAGE_SIZE}`);
  }, [merchantId, page]);

  useEffect(() => {
    let cancelled = false;
    fetchRows()
      .then((r) => { if (!cancelled && r) { setRows(r.items); setTotal(r.total); } })
      .catch(() => { if (!cancelled) setRows([]); });
    return () => { cancelled = true; };
  }, [fetchRows]);

  return (
    <div>
      <MerchantPicker onChange={(id) => { setRows(null); setPage(1); setMerchantId(id); }} />
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Audit Log</h1>
      <p className="mt-1 text-neutral-600">Who changed what, and when. Merchant admins only see their own parlour.</p>
      <div className="mt-5">
        {!rows ? <SkeletonList rows={5} /> : rows.length === 0 ? (
          <p className="text-neutral-500">No audit entries yet.</p>
        ) : (
          <div className="grid gap-2">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e7ded2] bg-white px-4 py-2.5 text-sm">
                <p>
                  <span className="font-semibold">{r.action}</span> {r.entityType}
                  <span className="text-neutral-500"> by {r.actor?.email ?? r.actorEmail ?? "unknown"} ({r.actorRole}){r.merchant ? ` · ${r.merchant.name}` : ""}</span>
                </p>
                <p className="text-neutral-500">{new Date(r.createdAt).toLocaleString("en-IN")}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      {total > PAGE_SIZE && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-full border px-4 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {page} of {Math.ceil(total / PAGE_SIZE)} ({total} entries)</span>
          <button disabled={page >= Math.ceil(total / PAGE_SIZE)} onClick={() => setPage(page + 1)} className="rounded-full border px-4 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
