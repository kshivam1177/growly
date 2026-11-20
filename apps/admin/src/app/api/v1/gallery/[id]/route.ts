import { NextRequest } from "next/server";
import { GalleryController } from "@/server/controllers";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return GalleryController.update(req, (await params).id); }
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return GalleryController.remove(req, (await params).id); }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return GalleryController.update(req, (await params).id); }
