import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/reservations";

export const dynamic = "force-dynamic";

// GET /api/reservations/availability?date=YYYY-MM-DD → remaining seats per slot.
export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date");
  if (!date) return NextResponse.json({ error: "date is required" }, { status: 400 });
  const slots = await getAvailability(date);
  return NextResponse.json({ slots });
}
