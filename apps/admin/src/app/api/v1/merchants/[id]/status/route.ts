import { NextRequest } from "next/server";
import { MerchantController } from "@/server/controllers";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return MerchantController.setActive(req, (await params).id); }
