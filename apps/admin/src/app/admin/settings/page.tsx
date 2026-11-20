"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/admin/api";
import { MerchantPicker, merchantQuery } from "@/components/admin/MerchantPicker";
import { SkeletonList } from "@/components/ui/Skeleton";
import { PALETTES, FONT_PAIRS, HERO_STYLES, TEMPLATES, SECTION_DEFINITIONS } from "@growly/shared";

interface Merchant {
  id: string; name: string; slug: string; tagline: string | null; about: string | null;
  logoUrl: string | null; heroImageUrl: string | null; address: string | null; city: string | null;
  phone: string | null; email: string | null; whatsappNumber: string | null; googleMapsUrl: string | null;
  timingsText: string | null; telegramChatId: string | null; telegramEnabled: boolean;
  emailNotifyEnabled: boolean; emailBaseUrl: string | null; emailAccessToken: string | null; emailSenderConfigId: string | null;
  templateId: string; themePalette: string; fontPair: string; heroStyle: string;
  animationsEnabled: boolean; sections: { key: string; enabled: boolean }[];
}

const inputCls = "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm";
const labelCls = "block text-sm font-medium";

export default function SettingsPage() {
  const [merchantId, setMerchantId] = useState<string | null | undefined>(undefined);
  const [m, setM] = useState<Merchant | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (merchantId === undefined) return;
    let cancelled = false;
    api<Merchant>(`/merchant${merchantQuery(merchantId)}`)
      .then((data) => { if (!cancelled) setM(data); })
      .catch((e) => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [merchantId]);

  if (merchantId === undefined || (merchantId && !m && !error)) {
    return <div><MerchantPicker onChange={(id) => { setM(null); setMerchantId(id); }} />{!error && <SkeletonList rows={4} />}{error && <p className="text-red-700">{error}</p>}</div>;
  }
  if (!m) return <div><MerchantPicker onChange={(id) => { setM(null); setMerchantId(id); }} /><p className="text-red-700">{error || "Could not load merchant."}</p></div>;

  const set = (patch: Partial<Merchant>) => setM({ ...m, ...patch });

  function moveSection(idx: number, dir: -1 | 1) {
    const sections = [...m!.sections];
    const j = idx + dir;
    if (j < 0 || j >= sections.length) return;
    [sections[idx], sections[j]] = [sections[j], sections[idx]];
    set({ sections });
  }

  async function save() {
    setSaved(""); setError("");
    try {
      const updated = await api<Merchant>(`/merchant${merchantQuery(merchantId ?? null)}`, { method: "PATCH", body: JSON.stringify(m) });
      setM(updated);
      setSaved("Saved & published — your live site now uses these settings.");
    } catch (e) { setError(e instanceof Error ? e.message : "Save failed"); }
  }

  return (
    <div>
      <MerchantPicker onChange={(id) => { setM(null); setMerchantId(id); }} />
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Site &amp; Theme</h1>
      <p className="mt-1 text-neutral-600">Your site: <strong>{m.slug}</strong>. Use Site Preview to try styles as a draft before saving here — saving publishes.</p>

      <section className="mt-6 grid gap-4 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Business details</h2>
        <label className={labelCls}>Parlour name<input className={inputCls} value={m.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <label className={labelCls}>Tagline<input className={inputCls} value={m.tagline ?? ""} onChange={(e) => set({ tagline: e.target.value })} /></label>
        <label className={`${labelCls} sm:col-span-2`}>About<textarea rows={4} className={inputCls} value={m.about ?? ""} onChange={(e) => set({ about: e.target.value })} /></label>
        <label className={labelCls}>Hero image URL<input className={inputCls} value={m.heroImageUrl ?? ""} onChange={(e) => set({ heroImageUrl: e.target.value })} /></label>
        <label className={labelCls}>Logo URL<input className={inputCls} value={m.logoUrl ?? ""} onChange={(e) => set({ logoUrl: e.target.value })} /></label>
        <label className={labelCls}>Address<input className={inputCls} value={m.address ?? ""} onChange={(e) => set({ address: e.target.value })} /></label>
        <label className={labelCls}>City<input className={inputCls} value={m.city ?? ""} onChange={(e) => set({ city: e.target.value })} /></label>
        <label className={labelCls}>Phone<input className={inputCls} value={m.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} /></label>
        <label className={labelCls}>Email<input className={inputCls} value={m.email ?? ""} onChange={(e) => set({ email: e.target.value })} /></label>
        <label className={labelCls}>WhatsApp number (with country code)<input className={inputCls} value={m.whatsappNumber ?? ""} onChange={(e) => set({ whatsappNumber: e.target.value })} /></label>
        <label className={labelCls}>Google Maps link<input className={inputCls} value={m.googleMapsUrl ?? ""} onChange={(e) => set({ googleMapsUrl: e.target.value })} /></label>
        <label className={`${labelCls} sm:col-span-2`}>Timings text<input className={inputCls} value={m.timingsText ?? ""} onChange={(e) => set({ timingsText: e.target.value })} /></label>
      </section>

      <section className="mt-4 grid gap-4 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Look &amp; feel — safe presets only</h2>
        <label className={labelCls}>Template
          <select className={inputCls} value={m.templateId} onChange={(e) => set({ templateId: e.target.value })}>
            {TEMPLATES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </label>
        <label className={labelCls}>Colour palette
          <select className={inputCls} value={m.themePalette} onChange={(e) => set({ themePalette: e.target.value })}>
            {PALETTES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
          <span className="mt-2 flex gap-1">
            {PALETTES.filter((p) => p.key === m.themePalette).map((p) => (
              <span key={p.key} className="flex gap-1">
                {[p.primary, p.accent, p.bg].map((c) => <span key={c} className="h-5 w-5 rounded-full border" style={{ background: c }} />)}
              </span>
            ))}
          </span>
        </label>
        <label className={labelCls}>Font pair
          <select className={inputCls} value={m.fontPair} onChange={(e) => set({ fontPair: e.target.value })}>
            {FONT_PAIRS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
        </label>
        <label className={labelCls}>Hero style
          <select className={inputCls} value={m.heroStyle} onChange={(e) => set({ heroStyle: e.target.value })}>
            {HERO_STYLES.map((h) => <option key={h.key} value={h.key}>{h.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={m.animationsEnabled} onChange={(e) => set({ animationsEnabled: e.target.checked })} />
          Entrance animations on the public site
        </label>
      </section>

      <section className="mt-4 rounded-3xl border border-[#e7ded2] bg-white p-5">
        <h2 className="text-lg font-semibold">Sections — show, hide, reorder</h2>
        <div className="mt-3 grid gap-2">
          {m.sections.map((s, i) => {
            const def = SECTION_DEFINITIONS.find((d) => d.key === s.key);
            return (
              <div key={s.key} className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" disabled={def?.locked} checked={s.enabled}
                    onChange={(e) => { const sections = [...m.sections]; sections[i] = { ...s, enabled: e.target.checked }; set({ sections }); }} />
                  {def?.label ?? s.key}{def?.locked ? " (always on)" : ""}
                </label>
                <span className="flex gap-1">
                  <button type="button" className="rounded-lg border px-2 py-1 text-xs" onClick={() => moveSection(i, -1)}>↑</button>
                  <button type="button" className="rounded-lg border px-2 py-1 text-xs" onClick={() => moveSection(i, 1)}>↓</button>
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-4 grid gap-4 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Lead alerts — Telegram</h2>
        <label className={labelCls}>Telegram chat ID<input className={inputCls} value={m.telegramChatId ?? ""} onChange={(e) => set({ telegramChatId: e.target.value })} placeholder="e.g. 123456789" /></label>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={m.telegramEnabled} onChange={(e) => set({ telegramEnabled: e.target.checked })} />
          Send new enquiries to Telegram
        </label>
        <p className="text-sm text-neutral-500 sm:col-span-2">The platform bot token is configured by Growly. Message the bot once, then paste your chat ID here. WhatsApp alerts arrive in a later phase.</p>
      </section>

      <section className="mt-4 grid gap-4 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2">
        <h2 className="text-lg font-semibold sm:col-span-2">Lead alerts — Email</h2>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <input type="checkbox" checked={m.emailNotifyEnabled} onChange={(e) => set({ emailNotifyEnabled: e.target.checked })} />
          Email new enquiries to your business email address
        </label>
        <label className={labelCls}>Email service base URL<input className={inputCls} value={m.emailBaseUrl ?? ""} onChange={(e) => set({ emailBaseUrl: e.target.value })} placeholder="https://…/send (leave blank to use Growly defaults)" /></label>
        <label className={labelCls}>Sender config ID<input className={inputCls} value={m.emailSenderConfigId ?? ""} onChange={(e) => set({ emailSenderConfigId: e.target.value })} placeholder="Leave blank to use Growly defaults" /></label>
        <label className={labelCls}>Access token<input className={inputCls} value={m.emailAccessToken ?? ""} onChange={(e) => set({ emailAccessToken: e.target.value })} placeholder="Leave blank to use Growly defaults" /></label>
        <p className="text-sm text-neutral-500 sm:col-span-2">Enquiries are emailed to the business email address above. Fill in all three fields to send through your own email service; leave them blank and Growly&apos;s platform email settings are used instead.</p>
      </section>

      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
      {saved && <p className="mt-4 text-sm text-green-700">{saved}</p>}
      <button onClick={save} className="mt-5 rounded-full bg-[#77253d] px-8 py-3 text-sm font-semibold text-white">Save &amp; Publish</button>
    </div>
  );
}
