import type { Metadata } from "next";
import { getActiveOrders } from "@/lib/orders";
import { requireStaff, roleAtLeast } from "@/lib/auth";
import { OrderBoard } from "./OrderBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Order board" };

export default async function AdminOrdersPage() {
  const user = await requireStaff();
  const orders = await getActiveOrders();

  return <OrderBoard initialOrders={orders} canCancel={roleAtLeast(user.role, "MANAGER")} />;
}
