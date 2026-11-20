import { NextRequest } from "next/server";
import { GalleryController } from "@/server/controllers";
export async function GET(req: NextRequest) { return GalleryController.list(req); }
export async function POST(req: NextRequest) { return GalleryController.create(req); }
