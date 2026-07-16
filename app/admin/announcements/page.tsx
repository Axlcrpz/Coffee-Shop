import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getAllAnnouncements } from "@/lib/announcements";
import { AnnouncementManager } from "@/components/admin/AnnouncementManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Announcements" };

export default async function AdminAnnouncementsPage() {
  await requireStaff("MANAGER");
  const initial = await getAllAnnouncements();
  return <AnnouncementManager initial={initial} />;
}
