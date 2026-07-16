"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { rsvpCountFor } from "@/lib/events";

export type RsvpInput = { eventId: string; name: string; email?: string; partySize: number };

type Result = { ok: true } | { ok: false; error: string };

export async function rsvpToEvent(input: RsvpInput): Promise<Result> {
  const name = input.name?.trim();
  const partySize = Math.floor(Number(input.partySize));
  if (!name) return { ok: false, error: "Please enter your name." };
  if (!Number.isFinite(partySize) || partySize < 1 || partySize > 20) {
    return { ok: false, error: "Party size must be between 1 and 20." };
  }

  const event = await prisma.event.findUnique({ where: { id: input.eventId } });
  if (!event || !event.isPublished) return { ok: false, error: "This event isn't available." };
  if (event.startsAt.getTime() < Date.now()) {
    return { ok: false, error: "This event has already started." };
  }

  if (event.capacity != null) {
    const taken = await rsvpCountFor(event.id);
    if (taken + partySize > event.capacity) {
      const left = Math.max(0, event.capacity - taken);
      return {
        ok: false,
        error: left === 0 ? "This event is full." : `Only ${left} spot${left === 1 ? "" : "s"} left.`,
      };
    }
  }

  await prisma.eventRSVP.create({
    data: {
      eventId: event.id,
      name: name.slice(0, 80),
      email: input.email?.trim() || null,
      partySize,
    },
  });
  revalidatePath(`/events/${event.slug}`);
  revalidatePath("/events");
  revalidatePath("/admin/events");
  return { ok: true };
}
