import { NextRequest } from "next/server";
import { ServiceController } from "@/server/controllers";
export async function GET(req: NextRequest) { return ServiceController.list(req); }
export async function POST(req: NextRequest) { return ServiceController.create(req); }
