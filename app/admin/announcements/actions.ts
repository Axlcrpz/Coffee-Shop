"use server";

import { revalidatePath } from "next/cache";
import type { AnnouncementType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export type AnnouncementInput = {
  id?: string;
  title: string;
  body: string;
  type: AnnouncementType;
  isPublished: boolean;
  publishAt: string | null;
  expiresAt: string | null;
};

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function requireManager() {
  const user = await getCurrentUser();
  return user && roleAtLeast(user.role, "MANAGER") ? user : null;
}

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function revalidatePublic() {
  revalidatePath("/");
  revalidatePath("/order");
  revalidatePath("/admin/announcements");
}

export async function saveAnnouncement(input: AnnouncementInput): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  if (!input.title.trim() || !input.body.trim()) {
    return { ok: false, error: "Title and message are required." };
  }

  const data = {
    title: input.title.trim(),
    body: input.body.trim(),
    type: input.type,
    isPublished: input.isPublished,
    publishAt: parseDate(input.publishAt),
    expiresAt: parseDate(input.expiresAt),
  };

  if (input.id) {
    const a = await prisma.announcement.update({ where: { id: input.id }, data });
    await logAudit(user, "UPDATE", "Announcement", a.id, `Updated announcement "${a.title}"`);
    revalidatePublic();
    return { ok: true, id: a.id };
  }

  const a = await prisma.announcement.create({ data });
  await logAudit(user, "CREATE", "Announcement", a.id, `Created announcement "${a.title}"`);
  revalidatePublic();
  return { ok: true, id: a.id };
}

export async function deleteAnnouncement(id: string): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const a = await prisma.announcement.findUnique({ where: { id } });
  await prisma.announcement.delete({ where: { id } });
  await logAudit(user, "DELETE", "Announcement", id, `Deleted announcement "${a?.title ?? id}"`);
  revalidatePublic();
  return { ok: true };
}

export async function togglePublish(id: string, publish: boolean): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const a = await prisma.announcement.update({ where: { id }, data: { isPublished: publish } });
  await logAudit(
    user,
    "UPDATE",
    "Announcement",
    id,
    `${publish ? "Published" : "Unpublished"} "${a.title}"`,
  );
  revalidatePublic();
  return { ok: true };
}
