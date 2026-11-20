"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/components/admin/api";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      await api("/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#faf7f2] px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-3xl border border-[#e7ded2] bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#a5813f]">Growly</p>
        <h1 className="mt-2 text-3xl font-semibold" style={{ fontFamily: "var(--font-fraunces)" }}>Welcome back</h1>
        <p className="mt-1 text-sm text-neutral-500">Super admins and merchant admins sign in here — one portal, scoped by your role.</p>
        <label className="mt-6 block text-sm font-medium">Email
          <input name="email" type="email" required className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2.5" placeholder="you@example.com" />
        </label>
        <label className="mt-4 block text-sm font-medium">Password
          <input name="password" type="password" required className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2.5" placeholder="••••••••" />
        </label>
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="mt-6 w-full rounded-full bg-[#77253d] py-3 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
