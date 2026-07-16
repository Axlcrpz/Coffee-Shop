import type { Announcement } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AnnouncementView = {
  id: string;
  title: string;
  body: string;
  type: string;
  isPublished: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type PublicAnnouncement = { id: string; title: string; body: string; type: string };

function toView(a: Announcement): AnnouncementView {
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    type: a.type,
    isPublished: a.isPublished,
    publishAt: a.publishAt ? a.publishAt.toISOString() : null,
    expiresAt: a.expiresAt ? a.expiresAt.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  };
}

/** Published announcements currently within their schedule window. */
export async function getActiveAnnouncements(): Promise<PublicAnnouncement[]> {
  try {
    const now = new Date();
    const rows = await prisma.announcement.findMany({
      where: {
        isPublished: true,
        AND: [
          { OR: [{ publishAt: null }, { publishAt: { lte: now } }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    });
    return rows.map((a) => ({ id: a.id, title: a.title, body: a.body, type: a.type }));
  } catch (error) {
    console.warn("[announcements] unavailable:", error instanceof Error ? error.message : error);
    return [];
  }
}

export async function getAllAnnouncements(): Promise<AnnouncementView[]> {
  const rows = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" } });
  return rows.map(toView);
}
