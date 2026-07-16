import { getActiveAnnouncements } from "@/lib/announcements";
import { AnnouncementBanner } from "./AnnouncementBanner";

// Server wrapper so the announcement banner can live in the root layout and
// therefore appear on every public page — not just the homepage.
export async function SiteAnnouncements() {
  const announcements = await getActiveAnnouncements();
  if (announcements.length === 0) return null;
  return <AnnouncementBanner announcements={announcements} />;
}
