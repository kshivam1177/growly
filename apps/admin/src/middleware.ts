import { NextRequest, NextResponse } from "next/server";
import { APP_CONFIG } from "@/config";
import { verifySession } from "@/lib/auth";

/** Admin guard — /admin/** (except /admin/login) needs a valid session.
 *  Merchant customer sites are served by apps/web, not this app. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const token = req.cookies.get(APP_CONFIG.sessionCookieName)?.value;
    const session = token ? await verifySession(token) : null;
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
