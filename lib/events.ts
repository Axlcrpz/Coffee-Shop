import type { Event as DbEvent } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type EventView = {
  id: string;
  title: string;
  slug: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  startsAtLabel: string;
  location: string | null;
  capacity: number | null;
  imageId: string | null;
  imageUrl: string | null;
  isPublished: boolean;
  rsvpCount: number; // total guests (sum of party sizes)
  spotsLeft: number | null; // null = unlimited
};

function toView(e: DbEvent, rsvpCount: number): EventView {
  return {
    id: e.id,
    title: e.title,
    slug: e.slug,
    description: e.description,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt ? e.endsAt.toISOString() : null,
    startsAtLabel: e.startsAt.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    location: e.location,
    capacity: e.capacity,
    imageId: e.imageId,
    imageUrl: e.imageId ? `/api/images/${e.imageId}` : null,
    isPublished: e.isPublished,
    rsvpCount,
    spotsLeft: e.capacity != null ? Math.max(0, e.capacity - rsvpCount) : null,
  };
}

async function rsvpSums(eventIds: string[]): Promise<Map<string, number>> {
  if (eventIds.length === 0) return new Map();
  const groups = await prisma.eventRSVP.groupBy({
    by: ["eventId"],
    where: { eventId: { in: eventIds } },
    _sum: { partySize: true },
  });
  return new Map(groups.map((g) => [g.eventId, g._sum.partySize ?? 0]));
}

export async function getPublishedEvents(): Promise<EventView[]> {
  try {
    const cutoff = new Date(Date.now() - 6 * 3600 * 1000);
    const rows = await prisma.event.findMany({
      where: { isPublished: true, startsAt: { gte: cutoff } },
      orderBy: { startsAt: "asc" },
    });
    const sums = await rsvpSums(rows.map((r) => r.id));
    return rows.map((e) => toView(e, sums.get(e.id) ?? 0));
  } catch {
    return [];
  }
}

export async function getEventBySlug(slug: string): Promise<EventView | null> {
  const e = await prisma.event.findUnique({ where: { slug } });
  if (!e || !e.isPublished) return null;
  return toView(e, await rsvpCountFor(e.id));
}

export async function getAllEvents(): Promise<EventView[]> {
  const rows = await prisma.event.findMany({ orderBy: { startsAt: "desc" } });
  const sums = await rsvpSums(rows.map((r) => r.id));
  return rows.map((e) => toView(e, sums.get(e.id) ?? 0));
}

export async function rsvpCountFor(eventId: string): Promise<number> {
  const agg = await prisma.eventRSVP.aggregate({
    where: { eventId },
    _sum: { partySize: true },
  });
  return agg._sum.partySize ?? 0;
}
