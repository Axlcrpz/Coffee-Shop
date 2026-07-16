"use server";

import type { ImageFit } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";

type Result = { ok: true } | { ok: false; error: string };

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0.5));

// Save an image's display preferences (fit + focal point). Manager+.
export async function setImageDisplay(input: {
  imageId: string;
  fit: ImageFit;
  focalX: number;
  focalY: number;
}): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !roleAtLeast(user.role, "MANAGER")) return { ok: false, error: "Not authorized." };
  await prisma.image.update({
    where: { id: input.imageId },
    data: { fit: input.fit, focalX: clamp01(input.focalX), focalY: clamp01(input.focalY) },
  });
  return { ok: true };
}
