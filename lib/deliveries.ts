import { prisma } from "@/lib/prisma";

export type DeliveryOrderView = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string | null;
  address: string | null;
  landmark: string | null;
  instructions: string | null;
  total: number;
  deliveryFee: number | null;
  deliveryStatus: string;
  riderName: string | null;
  createdAt: number;
  itemCount: number;
};

/** Active delivery orders for the staff delivery board (oldest first). */
export async function getDeliveryOrders(): Promise<DeliveryOrderView[]> {
  const rows = await prisma.order.findMany({
    where: { type: "DELIVERY", deliveryStatus: { notIn: ["DELIVERED", "CANCELLED"] } },
    orderBy: { createdAt: "asc" },
    include: { items: { select: { quantity: true } } },
  });
  return rows.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    address: o.deliveryAddress,
    landmark: o.deliveryLandmark,
    instructions: o.deliveryInstructions,
    total: Number(o.total),
    deliveryFee: o.deliveryFee === null ? null : Number(o.deliveryFee),
    deliveryStatus: o.deliveryStatus ?? "AWAITING_RIDER",
    riderName: o.riderName,
    createdAt: o.createdAt.getTime(),
    itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
  }));
}
