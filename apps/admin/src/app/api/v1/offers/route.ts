import { NextRequest } from "next/server";
import { OfferController } from "@/server/controllers";
export async function GET(req: NextRequest) { return OfferController.list(req); }
export async function POST(req: NextRequest) { return OfferController.create(req); }
