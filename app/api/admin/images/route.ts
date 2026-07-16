import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB (images are compressed client-side first)
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

// Upload an image (manager+). The client compresses/resizes before sending.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !roleAtLeast(user.role, "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image is too large" }, { status: 400 });
  }

  const width = Number(form.get("width")) || null;
  const height = Number(form.get("height")) || null;
  const alt = (form.get("alt") as string | null)?.slice(0, 200) || null;
  const buffer = Buffer.from(await file.arrayBuffer());

  const image = await prisma.image.create({
    data: { data: buffer, mimeType: file.type, sizeBytes: buffer.length, width, height, alt },
  });
  await logAudit(user, "CREATE", "Image", image.id, `Uploaded image (${buffer.length} bytes)`);

  return NextResponse.json({ id: image.id, url: `/api/images/${image.id}`, width, height });
}
