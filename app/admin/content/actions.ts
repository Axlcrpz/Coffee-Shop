"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { CONTENT_KEYS, HOURS_KEY, type SiteContent } from "@/lib/site-content";

type Result = { ok: true } | { ok: false; error: string };

export async function updateContent(input: SiteContent): Promise<Result> {
  const user = await getCurrentUser();
  if (!user || !roleAtLeast(user.role, "MANAGER")) {
    return { ok: false, error: "Not authorized." };
  }
  if (!input.heroTitle.trim()) {
    return { ok: false, error: "Hero title can't be empty." };
  }

  const cleanHours = input.hours.filter((h) => h.day.trim() || h.time.trim());
  const entries: { key: string; value: string }[] = [
    { key: CONTENT_KEYS.heroEyebrow, value: input.heroEyebrow },
    { key: CONTENT_KEYS.heroTitle, value: input.heroTitle },
    { key: CONTENT_KEYS.heroSubtitle, value: input.heroSubtitle },
    { key: CONTENT_KEYS.aboutHeading, value: input.aboutHeading },
    { key: CONTENT_KEYS.aboutBody, value: input.aboutBody },
    { key: CONTENT_KEYS.phone, value: input.phone },
    { key: CONTENT_KEYS.email, value: input.email },
    { key: CONTENT_KEYS.address, value: input.address },
    { key: CONTENT_KEYS.mapsUrl, value: input.mapsUrl },
    { key: HOURS_KEY, value: JSON.stringify(cleanHours) },
  ];

  await prisma.$transaction(
    entries.map((e) =>
      prisma.setting.upsert({
        where: { key: e.key },
        update: { value: e.value },
        create: { key: e.key, value: e.value },
      }),
    ),
  );
  await logAudit(user, "UPDATE", "Setting", null, "Updated website content");
  revalidatePath("/");
  return { ok: true };
}
