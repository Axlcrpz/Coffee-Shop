import { prisma } from "@/lib/prisma";

export type OrderItemView = {
  productName: string;
  variantName: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  note: string | null;
};

export type OrderView = {
  orderNumber: string;
  status: string;
  type: string;
  tableNumber: string | null;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  notes: string | null;
  subtotal: number;
  total: number;
  deliveryAddress: string | null;
  deliveryLandmark: string | null;
  deliveryInstructions: string | null;
  deliveryFee: number | null;
  deliveryStatus: string | null;
  riderName: string | null;
  createdAt: Date;
  items: OrderItemView[];
};

export async function getOrderByNumber(orderNumber: string): Promise<OrderView | null> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order) return null;

  return {
    orderNumber: order.orderNumber,
    status: order.status,
    type: order.type,
    tableNumber: order.tableNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    notes: order.notes,
    subtotal: Number(order.subtotal),
    total: Number(order.total),
    deliveryAddress: order.deliveryAddress,
    deliveryLandmark: order.deliveryLandmark,
    deliveryInstructions: order.deliveryInstructions,
    deliveryFee: order.deliveryFee === null ? null : Number(order.deliveryFee),
    deliveryStatus: order.deliveryStatus,
    riderName: order.riderName,
    createdAt: order.createdAt,
    items: order.items.map((i) => ({
      productName: i.productName,
      variantName: i.variantName,
      unitPrice: Number(i.unitPrice),
      quantity: i.quantity,
      lineTotal: Number(i.lineTotal),
      note: i.note,
    })),
  };
}

export type OrderSummary = {
  id: string;
  orderNumber: string;
  status: string;
  type: string;
  tableNumber: string | null;
  customerName: string;
  total: number;
  createdAt: number; // epoch ms — passed to the client board
  items: { productName: string; quantity: number }[];
};

/** Active (not completed/cancelled) orders for the staff board, oldest first. */
export async function getActiveOrders(): Promise<OrderSummary[]> {
  const orders = await prisma.order.findMany({
    where: { status: { in: ["PLACED", "BREWING", "READY"] } },
    orderBy: { createdAt: "asc" },
    include: { items: true },
  });
  return orders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    type: o.type,
    tableNumber: o.tableNumber,
    customerName: o.customerName,
    total: Number(o.total),
    createdAt: o.createdAt.getTime(),
    items: o.items.map((i) => ({ productName: i.productName, quantity: i.quantity })),
  }));
}

/** Just the status for an order — used by the customer-facing live tracker. */
export async function getOrderStatus(orderNumber: string): Promise<string | null> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    select: { status: true },
  });
  return order?.status ?? null;
}
