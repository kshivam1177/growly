import { NextRequest } from "next/server";
import { NotificationController } from "@/server/controllers";
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return NotificationController.retry(req, (await params).id); }
