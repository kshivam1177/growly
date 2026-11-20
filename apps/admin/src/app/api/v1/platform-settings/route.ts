import { NextRequest } from "next/server";
import { PlatformSettingsController } from "@/server/controllers";
export async function GET() { return PlatformSettingsController.list(); }
export async function PATCH(req: NextRequest) { return PlatformSettingsController.set(req); }
