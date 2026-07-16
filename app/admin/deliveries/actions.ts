"use server";

import { revalidatePath } from "next/cache";
import type { DeliveryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

type Result = { ok: true } | { ok: false; error: string };

function revalidate(orderNumber: string) {
  revalidatePath("/admin/deliveries");
  revalidatePath(`/order/${orderNumber}`);
}

/** Staff (the "rider") proposes a delivery fee → awaits customer approval. */
export async function setDeliveryFee(
  orderId: string,
  fee: number,
  riderName: string,
): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not authorized." };
  if (!Number.isFinite(fee) || fee < 0) return { ok: false, error: "Enter a valid delivery fee." };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.type !== "DELIVERY") return { ok: false, error: "Not a delivery order." };
  await prisma.order.update({
    where: { id: orderId },
    data: { deliveryFee: fee, riderName: riderName?.trim() || null, deliveryStatus: "FEE_PROPOSED" },
  });
  await logAudit(user, "UPDATE", "Order", orderId, `Proposed delivery fee ${fee} for ${order.orderNumber}`);
  revalidate(order.orderNumber);
  return { ok: true };
}

const NEXT: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
  FEE_APPROVED: "PREPARING",
  PREPARING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

export async function advanceDelivery(orderId: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not authorized." };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order?.deliveryStatus) return { ok: false, error: "Not a delivery order." };
  const next = NEXT[order.deliveryStatus];
  if (!next) return { ok: false, error: "This delivery can't be advanced from here." };
  await prisma.order.update({
    where: { id: orderId },
    // Mark the whole order complete once delivered.
    data: next === "DELIVERED" ? { deliveryStatus: next, status: "COMPLETED" } : { deliveryStatus: next },
  });
  await logAudit(user, "UPDATE", "Order", orderId, `Delivery ${order.orderNumber} → ${next}`);
  revalidate(order.orderNumber);
  return { ok: true };
}

export async function cancelDelivery(orderId: string): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Not authorized." };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Not found." };
  await prisma.order.update({
    where: { id: orderId },
    data: { deliveryStatus: "CANCELLED", status: "CANCELLED" },
  });
  await logAudit(user, "UPDATE", "Order", orderId, `Cancelled delivery ${order.orderNumber}`);
  revalidate(order.orderNumber);
  return { ok: true };
}
