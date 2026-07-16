import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/customer-auth";

export const dynamic = "force-dynamic";

// Current member's redeemable point balance (used by the checkout UI).
export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ authenticated: false, points: 0 });
  return NextResponse.json({ authenticated: true, points: customer.points });
}
