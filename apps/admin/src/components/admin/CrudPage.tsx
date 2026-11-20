"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { MerchantPicker, merchantQuery } from "./MerchantPicker";
import { SkeletonList } from "@/components/ui/Skeleton";

export interface FieldDef {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "checkbox" | "date";
  placeholder?: string;
}

interface Props {
  title: string;
  endpoint: string; // e.g. "/services"
  fields: FieldDef[];
  display: (row: Record<string, unknown>) => { title: string; sub?: string };
}

/** One reusable CRUD list+form used by Services, Gallery and Offers pages. */
export function CrudPage({ title, endpoint, fields, display }: Props) {
  const [merchantId, setMerchantId] = useState<string | null | undefined>(undefined);
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const fetchRows = useCallback(async (): Promise<Record<string, unknown>[] | null> => {
    if (merchantId === undefined) return null;
    return api<Record<string, unknown>[]>(`${endpoint}${merchantQuery(merchantId)}`);
  }, [endpoint, merchantId]);

  const load = useCallback(() => {
    fetchRows().then((data) => { if (data) setRows(data); }).catch((e) => setError(e instanceof Error ? e.message : "Load failed"));
  }, [fetchRows]);

  useEffect(() => {
    let cancelled = false;
    fetchRows()
      .then((data) => { if (!cancelled && data) setRows(data); })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : "Load failed"); });
    return () => { cancelled = true; };
  }, [fetchRows]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await api(`${endpoint}/${editingId}`, { method: "PATCH", body: JSON.stringify(form) });
      } else {
        await api(`${endpoint}${merchantQuery(merchantId ?? null)}`, { method: "POST", body: JSON.stringify(form) });
      }
      setForm({}); setEditingId(null); load();
    } catch (err) { setError(err instanceof Error ? err.message : "Save failed"); }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this item?")) return;
    await api(`${endpoint}/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div>
      <MerchantPicker onChange={(id) => { setRows(null); setMerchantId(id); }} />
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>{title}</h1>

      <form onSubmit={submit} className="mt-5 grid gap-3 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2">
        {fields.map((f) => (
          <label key={f.key} className={`text-sm font-medium ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
            {f.label}
            {f.type === "checkbox" ? (
              <input type="checkbox" className="ml-2" checked={Boolean(form[f.key])}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.checked })} />
            ) : f.type === "textarea" ? (
              <textarea rows={3} className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2"
                value={String(form[f.key] ?? "")} placeholder={f.placeholder}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            ) : (
              <input type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2"
                value={String(form[f.key] ?? "")} placeholder={f.placeholder}
                onChange={(e) => setForm({ ...form, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })} />
            )}
          </label>
        ))}
        <div className="flex items-center gap-2 sm:col-span-2">
          <button className="rounded-full bg-[#77253d] px-6 py-2.5 text-sm font-semibold text-white">
            {editingId ? "Save changes" : `Add ${title.slice(0, -1).toLowerCase()}`}
          </button>
          {editingId && <button type="button" className="text-sm underline" onClick={() => { setEditingId(null); setForm({}); }}>Cancel edit</button>}
        </div>
        {error && <p className="text-sm text-red-700 sm:col-span-2">{error}</p>}
      </form>

      <div className="mt-5">
        {!rows ? <SkeletonList rows={4} /> : rows.length === 0 ? (
          <p className="text-neutral-500">Nothing here yet — add your first one above.</p>
        ) : (
          <div className="grid gap-3">
            {rows.map((row) => {
              const d = display(row);
              return (
                <div key={String(row.id)} className="flex items-center justify-between gap-3 rounded-2xl border border-[#e7ded2] bg-white px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{d.title}</p>
                    {d.sub && <p className="truncate text-sm text-neutral-500">{d.sub}</p>}
                  </div>
                  <div className="flex shrink-0 gap-2 text-sm">
                    <button className="rounded-full border px-3 py-1.5" onClick={() => { setEditingId(String(row.id)); setForm(row); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                    <button className="rounded-full border border-red-200 px-3 py-1.5 text-red-700" onClick={() => remove(String(row.id))}>Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
