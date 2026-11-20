import { NextRequest } from "next/server";
import { NotificationController } from "@/server/controllers";
export async function GET(req: NextRequest) { return NotificationController.list(req); }
