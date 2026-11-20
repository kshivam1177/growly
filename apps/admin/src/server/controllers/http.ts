import { NextResponse } from "next/server";
import { getActor } from "@/lib/auth";
import type { ActorContext } from "@/types";

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status });
}
export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function mapError(err: unknown): NextResponse {
  const message = err instanceof Error ? err.message : "Unexpected error";
  // Service-layer validation failures carry a user-safe message after the prefix.
  if (message.startsWith("VALIDATION:")) {
    return jsonError(message.slice("VALIDATION:".length).trim(), 422);
  }
  switch (message) {
    case "FORBIDDEN":
    case "FORBIDDEN_MERCHANT_SCOPE":
      return jsonError("Forbidden", 403);
    case "NOT_FOUND":
      return jsonError("Not found", 404);
    case "MERCHANT_SCOPE_REQUIRED":
      return jsonError("A merchant scope is required for this operation", 400);
    case "RESERVED_SLUG":
      return jsonError("This slug is reserved and cannot be used for a merchant", 422);
    case "RATE_LIMITED":
      return jsonError("Too many attempts — please wait a few minutes and try again", 429);
    default:
      console.error(err);
      return jsonError("Internal server error", 500);
  }
}

export async function withActor(handler: (actor: ActorContext) => Promise<NextResponse>): Promise<NextResponse> {
  const actor = await getActor();
  if (!actor) return jsonError("Unauthenticated", 401);
  try {
    return await handler(actor);
  } catch (err) {
    return mapError(err);
  }
}

export async function withPublic(handler: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await handler();
  } catch (err) {
    return mapError(err);
  }
}

import { env } from "@/lib/env";

/** CORS for the public site API — apps/web calls it cross-origin. */
export function withCors(res: NextResponse): NextResponse {
  res.headers.set("Access-Control-Allow-Origin", env.WEB_APP_URL);
  res.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.headers.set("Vary", "Origin");
  return res;
}
export function corsPreflight(): NextResponse {
  return withCors(new NextResponse(null, { status: 204 }));
}
