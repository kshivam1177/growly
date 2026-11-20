import { NextRequest } from "next/server";
import { UserController } from "@/server/controllers";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return UserController.setStatus(req, (await params).id); }
