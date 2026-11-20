import { NextRequest } from "next/server";
import { LeadController } from "@/server/controllers";
export async function GET(req: NextRequest) { return LeadController.list(req); }
