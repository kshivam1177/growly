"use client";

import { useState } from "react";
import { env } from "@/lib/env";
import type { SchemaService } from "@growly/shared";

interface Props { slug: string; services: SchemaService[] }

export function LeadForm({ slug, services }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending"); setError("");
    const form = new FormData(e.currentTarget);
    const preferred = String(form.get("preferredDateTime") ?? "");
    try {
      const res = await fetch(`${env.publicApiBaseUrl}/api/v1/public/sites/${encodeURIComponent(slug)}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          phone: String(form.get("phone") ?? ""),
          serviceId: String(form.get("serviceId") ?? "") || null,
          preferredDateTime: preferred ? new Date(preferred).toISOString() : null,
          message: String(form.get("message") ?? "") || null,
          company: String(form.get("company") ?? ""),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Something went wrong");
      setState("sent");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-2xl border p-6 text-center" style={{ borderColor: "var(--line)" }}>
        <p className="text-xl font-semibold">Thank you! 🌸</p>
        <p className="mt-2 text-sm opacity-80">Your enquiry has been sent. The parlour will call or WhatsApp you shortly.</p>
      </div>
    );
  }

  const inputCls = "w-full rounded-xl border bg-white/70 px-4 py-3 text-sm outline-none";
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <input name="name" required minLength={2} placeholder="Your name" className={inputCls} style={{ borderColor: "var(--line)" }} />
      <input name="phone" required placeholder="Phone / WhatsApp number" className={inputCls} style={{ borderColor: "var(--line)" }} />
      <select name="serviceId" className={inputCls} style={{ borderColor: "var(--line)" }} defaultValue="">
        <option value="">Which service are you interested in? (optional)</option>
        {services.map((s) => <option key={s.id} value={s.id}>{s.name} — ₹{s.price.toLocaleString("en-IN")}</option>)}
      </select>
      <label className="text-xs font-medium uppercase tracking-wider opacity-70">
        Preferred date &amp; time (optional)
        <input type="datetime-local" name="preferredDateTime" className={`${inputCls} mt-1`} style={{ borderColor: "var(--line)" }} />
      </label>
      <textarea name="message" rows={3} placeholder="Anything we should know? (optional)" className={inputCls} style={{ borderColor: "var(--line)" }} />
      {/* Honeypot: hidden from humans; bots that fill it are silently dropped server-side. */}
      <input name="company" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px opacity-0" />
      <p className="text-center text-xs" style={{ color: "var(--muted)" }}>
        Your name and phone are shared with the parlour so they can respond.
      </p>
      {state === "error" && <p className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={state === "sending"}
        className="rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60"
        style={{ background: "var(--primary)", color: "var(--primary-ink)" }}>
        {state === "sending" ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
