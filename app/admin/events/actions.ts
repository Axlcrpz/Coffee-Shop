"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export type EventInput = {
  id?: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  capacity: number | null;
  imageId: string | null;
  isPublished: boolean;
};

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function requireManager() {
  const user = await getCurrentUser();
  return user && roleAtLeast(user.role, "MANAGER") ? user : null;
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "event";
}

function parseDate(s: string | null): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function revalidatePublic() {
  revalidatePath("/events");
  revalidatePath("/admin/events");
}

export async function saveEvent(input: EventInput): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  if (!input.title.trim()) return { ok: false, error: "Title is required." };
  const startsAt = parseDate(input.startsAt);
  if (!startsAt) return { ok: false, error: "Please set a start date and time." };

  const data = {
    title: input.title.trim(),
    description: input.description.trim(),
    startsAt,
    endsAt: parseDate(input.endsAt),
    location: input.location?.trim() || null,
    capacity: input.capacity != null && input.capacity > 0 ? Math.floor(input.capacity) : null,
    imageId: input.imageId,
    isPublished: input.isPublished,
  };

  if (input.id) {
    const e = await prisma.event.update({ where: { id: input.id }, data });
    await logAudit(user, "UPDATE", "Event", e.id, `Updated event "${e.title}"`);
    revalidatePublic();
    return { ok: true, id: e.id };
  }

  const base = slugify(input.title);
  let slug = base;
  let n = 1;
  while (await prisma.event.findUnique({ where: { slug } })) slug = `${base}-${++n}`;
  const e = await prisma.event.create({ data: { ...data, slug } });
  await logAudit(user, "CREATE", "Event", e.id, `Created event "${e.title}"`);
  revalidatePublic();
  return { ok: true, id: e.id };
}

export async function deleteEvent(id: string): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const e = await prisma.event.findUnique({ where: { id } });
  await prisma.event.delete({ where: { id } }); // cascades RSVPs
  await logAudit(user, "DELETE", "Event", id, `Deleted event "${e?.title ?? id}"`);
  revalidatePublic();
  return { ok: true };
}

export async function togglePublish(id: string, publish: boolean): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const e = await prisma.event.update({ where: { id }, data: { isPublished: publish } });
  await logAudit(user, "UPDATE", "Event", id, `${publish ? "Published" : "Unpublished"} "${e.title}"`);
  revalidatePublic();
  return { ok: true };
}
