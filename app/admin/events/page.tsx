import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getAllEvents } from "@/lib/events";
import { EventManager } from "@/components/admin/EventManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Events" };

export default async function AdminEventsPage() {
  await requireStaff("MANAGER");
  const events = await getAllEvents();
  return <EventManager initial={events} />;
}
