import { requireStaff } from "@/lib/auth";
import { getDeliveryOrders } from "@/lib/deliveries";
import { DeliveryManager } from "@/components/admin/DeliveryManager";

export const dynamic = "force-dynamic";

export default async function AdminDeliveriesPage() {
  await requireStaff();
  const orders = await getDeliveryOrders();
  return <DeliveryManager orders={orders} />;
}
