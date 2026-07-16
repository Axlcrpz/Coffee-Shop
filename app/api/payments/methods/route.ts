import { NextResponse } from "next/server";
import { getActivePaymentMethods } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Active payment methods for the checkout UI.
export async function GET() {
  const methods = await getActivePaymentMethods();
  return NextResponse.json({ methods });
}
