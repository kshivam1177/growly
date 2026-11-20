import { NextRequest } from "next/server";
import { PreviewController } from "@/server/controllers";
export async function POST(req: NextRequest) { return PreviewController.issue(req); }
