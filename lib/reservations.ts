import type { Prisma, Reservation } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Accepts either the shared client or a transaction client, so capacity checks
// can run inside the same transaction as the insert (see createReservation).
type Db = typeof prisma | Prisma.TransactionClient;

// Simple capacity model: a fixed number of seats, hourly seatings, each holding
// a table for 90 minutes. Good enough for a small café; tune as needed.
export const SEAT_CAPACITY = 24;
export const DURATION_MINUTES = 90;
export const SLOT_TIMES: string[] = Array.from({ length: 13 }, (_, i) => {
  const h = 9 + i; // 09:00 … 21:00 (last seating)
  return `${String(h).padStart(2, "0")}:00`;
});

export function combineDateTime(dateStr: string, timeStr: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  const t = /^(\d{2}):(\d{2})$/.exec(timeStr);
  if (!m || !t) return null;
  const d = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(t[1]),
    Number(t[2]),
    0,
    0,
  );
  return Number.isNaN(d.getTime()) ? null : d;
}

function overlaps(aStart: Date, aDur: number, bStart: Date, bDur: number): boolean {
  const aEnd = aStart.getTime() + aDur * 60000;
  const bEnd = bStart.getTime() + bDur * 60000;
  return aStart.getTime() < bEnd && bStart.getTime() < aEnd;
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

async function reservationsForDay(dateStr: string, db: Db = prisma): Promise<Reservation[]> {
  const dayStart = combineDateTime(dateStr, "00:00");
  if (!dayStart) return [];
  const dayEnd = new Date(dayStart.getTime() + 24 * 3600 * 1000);
  return db.reservation.findMany({
    where: { date: { gte: dayStart, lt: dayEnd }, status: { not: "CANCELLED" } },
  });
}

export type SlotAvailability = { time: string; remaining: number };

export async function getAvailability(dateStr: string): Promise<SlotAvailability[]> {
  try {
    const day = await reservationsForDay(dateStr);
    return SLOT_TIMES.map((time) => {
      const slotStart = combineDateTime(dateStr, time)!;
      const taken = day
        .filter((r) => overlaps(slotStart, DURATION_MINUTES, r.date, r.durationMinutes))
        .reduce((sum, r) => sum + r.partySize, 0);
      return { time, remaining: Math.max(0, SEAT_CAPACITY - taken) };
    });
  } catch {
    return SLOT_TIMES.map((time) => ({ time, remaining: SEAT_CAPACITY }));
  }
}

/** Seats already committed across reservations overlapping `date`. */
export async function seatsTaken(date: Date, db: Db = prisma): Promise<number> {
  const day = await reservationsForDay(dayKey(date), db);
  return day
    .filter((r) => overlaps(date, DURATION_MINUTES, r.date, r.durationMinutes))
    .reduce((sum, r) => sum + r.partySize, 0);
}

export type ReservationView = {
  id: string;
  reference: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  partySize: number;
  date: string;
  dateLabel: string; // preformatted server-side to avoid hydration drift
  status: string;
  notes: string | null;
};

function toView(r: Reservation): ReservationView {
  return {
    id: r.id,
    reference: r.reference,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    customerEmail: r.customerEmail,
    partySize: r.partySize,
    date: r.date.toISOString(),
    dateLabel: r.date.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
    status: r.status,
    notes: r.notes,
  };
}

export async function getReservationByRef(reference: string): Promise<ReservationView | null> {
  const r = await prisma.reservation.findUnique({ where: { reference } });
  return r ? toView(r) : null;
}

export async function getUpcomingReservations(): Promise<ReservationView[]> {
  const since = new Date(Date.now() - 2 * 3600 * 1000);
  const rows = await prisma.reservation.findMany({
    where: { date: { gte: since } },
    orderBy: { date: "asc" },
    take: 100,
  });
  return rows.map(toView);
}
