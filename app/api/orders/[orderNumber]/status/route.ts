import { NextResponse } from "next/server";
import { getOrderStatus } from "@/lib/orders";

// Customer polls this to track their order. The order number acts as the
// capability — only status is returned, no personal details.
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: { orderNumber: string } },
) {
  const status = await getOrderStatus(params.orderNumber);
  if (!status) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  return NextResponse.json({ status });
}
