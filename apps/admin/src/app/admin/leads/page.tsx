"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { MerchantPicker, merchantQuery } from "@/components/admin/MerchantPicker";
import { SkeletonList } from "@/components/ui/Skeleton";
import { LEAD_STATUSES } from "@growly/shared";

interface Lead {
  id: string; name: string; phone: string; message: string | null;
  preferredDateTime: string | null; status: string; source: string; createdAt: string;
  service?: { name: string } | null; merchant?: { name: string; slug: string } | null;
}

interface NotificationRow {
  id: string; channel: string; status: string; detail: string | null;
  leadId: string | null; createdAt: string;
}

export default function LeadsPage() {
  const [merchantId, setMerchantId] = useState<string | null | undefined>(undefined);
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [notifications, setNotifications] = useState<NotificationRow[] | null>(null);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 50;

  const fetchAll = useCallback(async (): Promise<{ leads: Lead[]; notifications: NotificationRow[]; total: number } | null> => {
    if (merchantId === undefined) return null;
    const sep = merchantId ? "&" : "?";
    const [leadsRes, notifications] = await Promise.all([
      api<{ items: Lead[]; total: number }>(`/leads${merchantQuery(merchantId)}${sep}page=${page}&pageSize=${PAGE_SIZE}`),
      api<NotificationRow[]>(`/notifications${merchantQuery(merchantId)}`),
    ]);
    return { leads: leadsRes.items, notifications, total: leadsRes.total };
  }, [merchantId, page]);

  const load = useCallback(() => {
    fetchAll()
      .then((data) => { if (data) { setLeads(data.leads); setNotifications(data.notifications); setTotal(data.total); } })
      .catch(() => { setLeads([]); setNotifications([]); });
  }, [fetchAll]);

  useEffect(() => {
    let cancelled = false;
    fetchAll()
      .then((data) => { if (!cancelled && data) { setLeads(data.leads); setNotifications(data.notifications); setTotal(data.total); } })
      .catch(() => { if (!cancelled) { setLeads([]); setNotifications([]); } });
    return () => { cancelled = true; };
  }, [fetchAll]);

  async function retryNotification(id: string) {
    await api(`/notifications/${id}/retry`, { method: "POST" });
    load();
  }

  async function setStatus(id: string, status: string) {
    await api(`/leads/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    load();
  }

  return (
    <div>
      <MerchantPicker onChange={(id) => { setLeads(null); setNotifications(null); setMerchantId(id); }} />
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Leads</h1>
      <p className="mt-1 text-neutral-600">Enquiries from your website, newest first.</p>
      <div className="mt-5">
        {!leads ? <SkeletonList rows={4} /> : leads.length === 0 ? (
          <p className="text-neutral-500">No enquiries yet.</p>
        ) : (
          <div className="grid gap-3">
            {leads.map((lead) => (
              <div key={lead.id} className="rounded-2xl border border-[#e7ded2] bg-white px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{lead.name} <span className="font-normal text-neutral-500">· {lead.phone}</span></p>
                    <p className="text-sm text-neutral-600">
                      {lead.service?.name ?? "General enquiry"}
                      {lead.merchant ? ` · ${lead.merchant.name}` : ""}
                      {lead.preferredDateTime ? ` · Prefers ${new Date(lead.preferredDateTime).toLocaleString("en-IN")}` : ""}
                      {` · ${new Date(lead.createdAt).toLocaleString("en-IN")}`}
                    </p>
                    {lead.message && <p className="mt-1 text-sm">“{lead.message}”</p>}
                  </div>
                  <select value={lead.status} onChange={(e) => setStatus(lead.id, e.target.value)}
                    className="rounded-full border border-neutral-300 px-3 py-1.5 text-sm">
                    {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {total > PAGE_SIZE && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-full border px-4 py-1.5 disabled:opacity-40">Previous</button>
          <span>Page {page} of {Math.ceil(total / PAGE_SIZE)} ({total} leads)</span>
          <button disabled={page >= Math.ceil(total / PAGE_SIZE)} onClick={() => setPage(page + 1)} className="rounded-full border px-4 py-1.5 disabled:opacity-40">Next</button>
        </div>
      )}

      <h2 className="mt-10 text-2xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Notifications</h2>
      <p className="mt-1 text-neutral-600">One row per lead alert attempt. Failed alerts can be re-sent.</p>
      <div className="mt-5">
        {!notifications ? <SkeletonList rows={3} /> : notifications.length === 0 ? (
          <p className="text-neutral-500">No notification attempts yet.</p>
        ) : (
          <div className="grid gap-2">
            {notifications.map((n) => (
              <div key={n.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7ded2] bg-white px-4 py-2.5 text-sm">
                <p>
                  <span className="font-semibold">{n.channel}</span>{" "}
                  <span className={n.status === "FAILED" ? "text-red-700" : n.status === "SENT" ? "text-green-700" : "text-neutral-500"}>{n.status}</span>
                  <span className="text-neutral-500"> · {n.detail ?? ""} · {new Date(n.createdAt).toLocaleString("en-IN")}</span>
                </p>
                {n.status === "FAILED" && (
                  <button onClick={() => retryNotification(n.id)}
                    className="rounded-full border px-3 py-1.5 text-sm font-medium">Retry</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
