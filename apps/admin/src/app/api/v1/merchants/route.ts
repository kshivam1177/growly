import { NextRequest } from "next/server";
import { MerchantController } from "@/server/controllers";
export async function GET(req: NextRequest) { return MerchantController.list(req); }
export async function POST(req: NextRequest) { return MerchantController.create(req); }
