"use server";

import type { OrderStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: "BREWING",
  BREWING: "READY",
  READY: "COMPLETED",
};

export async function advanceOrder(orderId: string) {
  // Any signed-in staff member can advance an order.
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false as const, error: "Order not found." };

  const next = NEXT_STATUS[order.status];
  if (!next) return { ok: false as const, error: "Order is already complete." };

  await prisma.order.update({ where: { id: orderId }, data: { status: next } });
  revalidatePath("/admin/orders");
  return { ok: true as const, status: next };
}

export async function cancelOrder(orderId: string) {
  // Cancelling is manager-and-up only — enforced server-side, not just in the UI.
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, error: "Not signed in." };
  if (!roleAtLeast(user.role, "MANAGER")) {
    return { ok: false as const, error: "Only managers can cancel orders." };
  }

  await prisma.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
  revalidatePath("/admin/orders");
  return { ok: true as const };
}
