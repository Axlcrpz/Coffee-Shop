import type { Metadata } from "next";
import { requireStaff, roleAtLeast } from "@/lib/auth";
import { getUpcomingReservations } from "@/lib/reservations";
import { ReservationTable } from "@/components/admin/ReservationTable";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Reservations" };

export default async function AdminReservationsPage() {
  const user = await requireStaff();
  const reservations = await getUpcomingReservations();
  return (
    <ReservationTable
      reservations={reservations}
      canCancel={roleAtLeast(user.role, "MANAGER")}
    />
  );
}
