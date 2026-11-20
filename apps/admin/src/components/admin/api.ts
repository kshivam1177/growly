"use client";

/** Tiny client for the /api/v1 API — the admin UI uses exactly the same
 *  versioned API external clients use. Session rides in the httpOnly cookie. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body.data as T;
}

export interface MeUser { id: string; email: string; role: string; merchantId: string | null; permissions: string[] }

export function useMerchantSelection() {
  // Super admins pick which merchant they are managing; stored locally.
  const key = "growly:selectedMerchantId";
  return {
    get: () => (typeof window === "undefined" ? null : window.localStorage.getItem(key)),
    set: (id: string) => window.localStorage.setItem(key, id),
  };
}
