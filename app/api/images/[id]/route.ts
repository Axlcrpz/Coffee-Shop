import { prisma } from "@/lib/prisma";

// Public read: serve an uploaded image's bytes. Image ids are immutable, so we
// cache aggressively (a replacement gets a new id).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const image = await prisma.image.findUnique({ where: { id: params.id } });
  if (!image) return new Response("Not found", { status: 404 });

  return new Response(Buffer.from(image.data), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
