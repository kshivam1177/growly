import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";

/** Subdomain tenancy: <slug>.<base-domain> rewrites "/" to /site/<slug>.
 *  Path-based /site/[slug] always works (local dev). */
export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/") {
    const host = (req.headers.get("host") ?? "").split(":")[0];
    const base = env.baseDomain;
    if (host !== base && host.endsWith(`.${base}`)) {
      const slug = host.slice(0, -(base.length + 1)).split(".").pop();
      if (slug && slug !== "www") {
        const url = req.nextUrl.clone();
        url.pathname = `/site/${slug}`;
        return NextResponse.rewrite(url);
      }
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/"] };
