import { NextResponse } from "next/server";
import { getFullMenu } from "@/lib/products";

// Always read fresh from the database.
export const dynamic = "force-dynamic";

// GET /api/menu — JSON envelope mirrors the existing house style { success, data }.
export async function GET() {
  const data = await getFullMenu();
  return NextResponse.json({ success: true, count: data.length, data });
}
