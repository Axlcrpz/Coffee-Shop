"use server";

import { revalidatePath } from "next/cache";
import type { PaymentChannel, PaymentMethodKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export type PaymentMethodInput = {
  id?: string;
  name: string;
  kind: PaymentMethodKind;
  channel: PaymentChannel;
  accountName: string | null;
  accountNumber: string | null;
  instructions: string | null;
  qrImageId: string | null;
  isActive: boolean;
  priority: number;
};

type Result = { ok: true } | { ok: false; error: string };

async function requireOwner() {
  const u = await getCurrentUser();
  return u && roleAtLeast(u.role, "OWNER") ? u : null;
}
async function requireManager() {
  const u = await getCurrentUser();
  return u && roleAtLeast(u.role, "MANAGER") ? u : null;
}

function revalidate() {
  revalidatePath("/admin/payments");
  revalidatePath("/order/checkout");
}

export async function savePaymentMethod(input: PaymentMethodInput): Promise<Result> {
  const user = await requireOwner();
  if (!user) return { ok: false, error: "Only the Owner can manage payment methods." };
  if (!input.name.trim()) return { ok: false, error: "Name is required." };

  const data = {
    name: input.name.trim(),
    kind: input.kind,
    channel: input.channel,
    accountName: input.accountName?.trim() || null,
    accountNumber: input.accountNumber?.trim() || null,
    instructions: input.instructions?.trim() || null,
    qrImageId: input.qrImageId,
    isActive: input.isActive,
    priority: Number.isFinite(input.priority) ? input.priority : 0,
  };

  if (input.id) {
    const m = await prisma.paymentMethod.update({ where: { id: input.id }, data });
    await logAudit(user, "UPDATE", "PaymentMethod", m.id, `Updated payment method "${m.name}"`);
  } else {
    const m = await prisma.paymentMethod.create({ data });
    await logAudit(user, "CREATE", "PaymentMethod", m.id, `Created payment method "${m.name}"`);
  }
  revalidate();
  return { ok: true };
}

export async function deletePaymentMethod(id: string): Promise<Result> {
  const user = await requireOwner();
  if (!user) return { ok: false, error: "Only the Owner can manage payment methods." };
  const m = await prisma.paymentMethod.findUnique({ where: { id } });
  await prisma.paymentMethod.delete({ where: { id } });
  await logAudit(user, "DELETE", "PaymentMethod", id, `Deleted payment method "${m?.name ?? id}"`);
  revalidate();
  return { ok: true };
}

/** Manually verify or reject an online payment. Never automatic. */
export async function verifyPayment(
  paymentId: string,
  approve: boolean,
  note: string,
): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true },
  });
  if (!payment) return { ok: false, error: "Payment not found." };

  const status = approve ? "VERIFIED" : "REJECTED";
  await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status,
      verifiedById: user.id,
      verifiedAt: new Date(),
      events: {
        create: { status, byEmail: user.email, note: note?.trim().slice(0, 160) || null },
      },
    },
  });
  await logAudit(
    user,
    "UPDATE",
    "Payment",
    paymentId,
    `${approve ? "Verified" : "Rejected"} payment ${payment.transactionRef} (order ${payment.order.orderNumber})`,
  );
  revalidatePath("/admin/payments");
  return { ok: true };
}
