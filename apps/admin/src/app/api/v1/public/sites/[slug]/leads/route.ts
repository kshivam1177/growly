import { NextRequest } from "next/server";
import { LeadController } from "@/server/controllers";
import { corsPreflight } from "@/server/controllers/http";
export async function OPTIONS() { return corsPreflight(); }
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  return LeadController.createPublic(req, (await params).slug);
}
