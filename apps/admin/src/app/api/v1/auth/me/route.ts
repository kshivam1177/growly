import { AuthController } from "@/server/controllers";
export async function GET() { return AuthController.me(); }
