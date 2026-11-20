import { NextRequest } from "next/server";
import { MerchantController } from "@/server/controllers";
export async function GET(req: NextRequest) { return MerchantController.get(req); }
export async function PATCH(req: NextRequest) { return MerchantController.update(req); }
export async function PUT(req: NextRequest) { return MerchantController.update(req); }
