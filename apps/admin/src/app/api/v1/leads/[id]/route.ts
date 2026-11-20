import { NextRequest } from "next/server";
import { LeadController } from "@/server/controllers";
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return LeadController.setStatus(req, (await params).id); }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return LeadController.setStatus(req, (await params).id); }
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) { return LeadController.remove(req, (await params).id); }
