import { NextRequest } from "next/server";
import { OfferController } from "@/server/controllers";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return OfferController.update(req, (await params).id); }
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return OfferController.remove(req, (await params).id); }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return OfferController.update(req, (await params).id); }
