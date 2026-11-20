import { NextRequest } from "next/server";
import { ServiceController } from "@/server/controllers";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return ServiceController.update(req, (await params).id); }
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return ServiceController.remove(req, (await params).id); }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return ServiceController.update(req, (await params).id); }
