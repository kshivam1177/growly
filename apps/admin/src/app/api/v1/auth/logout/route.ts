import { AuthController } from "@/server/controllers";
export async function POST() { return AuthController.logout(); }
