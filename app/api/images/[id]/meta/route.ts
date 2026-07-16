import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Display metadata (fit + focal point) for an image, used by the admin uploader.
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const img = await prisma.image.findUnique({
    where: { id: params.id },
    select: { fit: true, focalX: true, focalY: true },
  });
  if (!img) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(img);
}
