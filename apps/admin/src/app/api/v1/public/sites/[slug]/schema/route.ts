import { NextRequest } from "next/server";
import { PublicSiteController } from "@/server/controllers";
import { corsPreflight } from "@/server/controllers/http";
export async function OPTIONS() { return corsPreflight(); }
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  return PublicSiteController.getSchema(req, (await params).slug);
}
