import { NextRequest } from "next/server";
import { AuthController } from "@/server/controllers";
export async function POST(req: NextRequest) { return AuthController.changePassword(req); }
