import { NextRequest } from "next/server";
import { AuditController } from "@/server/controllers";
export async function GET(req: NextRequest) { return AuditController.list(req); }
