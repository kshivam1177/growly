"use client";

import { useState } from "react";
import { api } from "@/components/admin/api";
import { MerchantPicker } from "@/components/admin/MerchantPicker";
import { PALETTES, FONT_PAIRS, HERO_STYLES, TEMPLATES } from "@growly/shared";

interface PreviewResponse { token: string; previewUrl: string; expiresInSeconds: number }

export default function PreviewPage() {
  const [merchantId, setMerchantId] = useState<string | null | undefined>(undefined);
  const [templateId, setTemplateId] = useState<string>(TEMPLATES[0].key);
  const [paletteId, setPaletteId] = useState<string>(PALETTES[0].key);
  const [fontPairId, setFontPairId] = useState<string>(FONT_PAIRS[0].key);
  const [heroStyle, setHeroStyle] = useState<string>(HERO_STYLES[0].key);
  const [animations, setAnimations] = useState(true);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewUrl, setPreviewUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setBusy(true); setError("");
    try {
      const res = await api<PreviewResponse>("/preview/token", {
        method: "POST",
        body: JSON.stringify({ merchantId: merchantId ?? undefined, templateId, paletteId, fontPairId, heroStyle, animations }),
      });
      setPreviewUrl(res.previewUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create preview");
    } finally { setBusy(false); }
  }

  const selectCls = "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm";
  return (
    <div>
      <MerchantPicker onChange={setMerchantId} />
      <h1 className="text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Site Preview</h1>
      <p className="mt-1 max-w-2xl text-neutral-600">
        Try template, colours and fonts here as a <strong>draft</strong> — the live site does not change.
        The preview link carries a short-lived token (15 mins) that makes the web app render your draft
        schema. When you like a look, apply the same choices under Site &amp; Theme and Save &amp; Publish.
      </p>

      <div className="mt-5 grid gap-3 rounded-3xl border border-[#e7ded2] bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-sm font-medium">Template
          <select className={selectCls} value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
            {TEMPLATES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Palette
          <select className={selectCls} value={paletteId} onChange={(e) => setPaletteId(e.target.value)}>
            {PALETTES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Font pair
          <select className={selectCls} value={fontPairId} onChange={(e) => setFontPairId(e.target.value)}>
            {FONT_PAIRS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">Hero style
          <select className={selectCls} value={heroStyle} onChange={(e) => setHeroStyle(e.target.value)}>
            {HERO_STYLES.map((h) => <option key={h.key} value={h.key}>{h.label}</option>)}
          </select>
        </label>
        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={animations} onChange={(e) => setAnimations(e.target.checked)} /> Animations
          </label>
          <button onClick={generate} disabled={busy} className="rounded-full bg-[#77253d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Preparing…" : "Show draft preview"}
          </button>
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      <div className="mt-5 flex items-center gap-2">
        <span className="text-sm font-medium">Device:</span>
        {(["desktop", "mobile"] as const).map((d) => (
          <button key={d} onClick={() => setDevice(d)}
            className={`rounded-full px-4 py-1.5 text-sm ${device === d ? "bg-[#232328] text-white" : "border border-neutral-300"}`}>
            {d === "desktop" ? "Desktop" : "Mobile"}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-3xl border border-[#e7ded2] bg-[#efe9df] p-3">
        {previewUrl ? (
          <iframe key={previewUrl} src={previewUrl} title="Merchant site draft preview"
            className="mx-auto h-[720px] w-full rounded-2xl bg-white shadow"
            style={{ maxWidth: device === "mobile" ? 390 : "100%" }} />
        ) : (
          <div className="flex h-64 items-center justify-center text-neutral-500">
            Pick a style above and click “Show draft preview”.
          </div>
        )}
      </div>
    </div>
  );
}
