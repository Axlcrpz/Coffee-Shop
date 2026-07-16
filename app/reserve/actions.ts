"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  DURATION_MINUTES,
  SEAT_CAPACITY,
  SLOT_TIMES,
  combineDateTime,
  seatsTaken,
} from "@/lib/reservations";
import { sendReservationConfirmation } from "@/lib/email";
import { getCurrentCustomer } from "@/lib/customer-auth";

export type ReservationInput = {
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  partySize: number;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  notes?: string;
};

type Result = { ok: true; reference: string } | { ok: false; error: string };

function generateReference(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  return `RSV-${date}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export async function createReservation(input: ReservationInput): Promise<Result> {
  // Reservations require an account — prevents anonymous spam and ties the
  // booking to a real customer we can contact.
  const customer = await getCurrentCustomer();
  if (!customer) return { ok: false, error: "Please sign in to reserve a table." };

  if (!input.customerName?.trim()) return { ok: false, error: "Please enter your name." };

  const partySize = Math.floor(Number(input.partySize));
  if (!Number.isFinite(partySize) || partySize < 1 || partySize > SEAT_CAPACITY) {
    return { ok: false, error: `Party size must be between 1 and ${SEAT_CAPACITY}.` };
  }
  if (!SLOT_TIMES.includes(input.time)) return { ok: false, error: "Please choose a valid time." };

  const date = combineDateTime(input.date, input.time);
  if (!date) return { ok: false, error: "Please choose a valid date and time." };
  if (date.getTime() < Date.now()) return { ok: false, error: "Please choose a future time." };

  const fullyBooked = (remaining: number) => ({
    ok: false as const,
    error:
      remaining <= 0
        ? "That time is fully booked — please pick another slot."
        : `Only ${remaining} seat${remaining === 1 ? "" : "s"} left at that time.`,
  });

  // Capacity check + insert run together in a Serializable transaction so two
  // simultaneous bookings for the same slot can't both pass the check and
  // overbook. On a serialization/deadlock or reference collision we retry.
  for (let attempt = 0; attempt < 6; attempt++) {
    const reference = generateReference();
    try {
      const outcome = await prisma.$transaction(
        async (tx) => {
          const taken = await seatsTaken(date, tx);
          if (taken + partySize > SEAT_CAPACITY) {
            return { kind: "full" as const, remaining: Math.max(0, SEAT_CAPACITY - taken) };
          }
          const created = await tx.reservation.create({
            data: {
              reference,
              customerName: input.customerName.trim(),
              customerPhone: input.customerPhone?.trim() || null,
              customerEmail: input.customerEmail?.trim() || null,
              partySize,
              date,
              durationMinutes: DURATION_MINUTES,
              notes: input.notes?.trim() || null,
              status: "PENDING",
            },
          });
          return { kind: "ok" as const, created };
        },
        { isolationLevel: "Serializable" },
      );

      if (outcome.kind === "full") return fullyBooked(outcome.remaining);

      revalidatePath("/admin/reservations");
      const email = outcome.created.customerEmail;
      if (email) {
        await sendReservationConfirmation({
          to: email,
          reference: outcome.created.reference,
          customerName: outcome.created.customerName,
          partySize: outcome.created.partySize,
          dateLabel: date.toLocaleString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
        });
      }
      return { ok: true, reference: outcome.created.reference };
    } catch (error) {
      const code = (error as { code?: string }).code;
      // P2002: reference collision. P2034: transaction write conflict/deadlock.
      if ((code === "P2002" || code === "P2034") && attempt < 5) continue;
      console.error("[createReservation] failed:", error);
      return { ok: false, error: "Couldn't create the reservation. Please try again." };
    }
  }
  return { ok: false, error: "That time just filled up — please try another slot." };
}
