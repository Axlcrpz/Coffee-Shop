"use server";

import { revalidatePath } from "next/cache";
import type { ReservationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

type Result = { ok: true } | { ok: false; error: string };

export async function setReservationStatus(
  id: string,
  status: ReservationStatus,
): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not signed in." };
  if (status === "CANCELLED" && !roleAtLeast(user.role, "MANAGER")) {
    return { ok: false, error: "Only managers can cancel reservations." };
  }

  const r = await prisma.reservation.update({ where: { id }, data: { status } });
  await logAudit(user, "UPDATE", "Reservation", id, `Reservation ${r.reference} → ${status}`);
  revalidatePath("/admin/reservations");
  return { ok: true };
}
