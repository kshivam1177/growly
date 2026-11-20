"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { SkeletonList } from "@/components/ui/Skeleton";

export default function PlatformSettingsPage() {
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState("");

  useEffect(() => {
    api<Record<string, unknown>>("/platform-settings").then((s) => {
      setSettings(s);
      setDraft(Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)])));
    }).catch(() => setSettings({}));
  }, []);

  async function save(key: string) {
    let value: unknown = draft[key];
    try { value = JSON.parse(draft[key]); } catch { /* keep as string */ }
    await api("/platform-settings", { method: "PATCH", body: JSON.stringify({ key, value }) });
    setSaved(`Saved ${key}`);
  }

  if (!settings) return <SkeletonList rows={4} />;
  return (
    <div>
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Platform Settings</h1>
      <p className="mt-1 text-neutral-600">Business configuration stored in the database — not in env files. Super admin only.</p>
      <div className="mt-5 grid gap-3">
        {Object.keys(settings).map((key) => (
          <div key={key} className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#e7ded2] bg-white px-4 py-3">
            <label className="min-w-44 text-sm font-semibold">{key}</label>
            <input className="min-w-64 flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-sm" value={draft[key] ?? ""}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
            <button className="rounded-full bg-[#232328] px-4 py-2 text-sm font-medium text-white" onClick={() => save(key)}>Save</button>
          </div>
        ))}
      </div>
      {saved && <p className="mt-3 text-sm text-green-700">{saved}</p>}
    </div>
  );
}
