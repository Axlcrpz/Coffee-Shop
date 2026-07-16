import type {
  PaymentChannel,
  PaymentMethodKind,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

function imageUrl(id: string | null): string | null {
  return id ? `/api/images/${id}` : null;
}

export function generateTxnRef(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  return `TXN-${date}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

// ── Public (checkout + order confirmation) ──────────────────────────────────

export type PublicPaymentMethod = {
  id: string;
  name: string;
  kind: PaymentMethodKind;
  channel: PaymentChannel;
  accountName: string | null;
  accountNumber: string | null;
  instructions: string | null;
  qrImageUrl: string | null;
};

export async function getActivePaymentMethods(): Promise<PublicPaymentMethod[]> {
  try {
    const rows = await prisma.paymentMethod.findMany({
      where: { isActive: true },
      orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
    });
    return rows.map((m) => ({
      id: m.id,
      name: m.name,
      kind: m.kind,
      channel: m.channel,
      accountName: m.accountName,
      accountNumber: m.accountNumber,
      instructions: m.instructions,
      qrImageUrl: imageUrl(m.qrImageId),
    }));
  } catch {
    return [];
  }
}

/**
 * Create the Payment for a freshly-created order. Runs inside the order's
 * transaction. Amount is bound server-side to the order total — never trusted
 * from the client. A collision on the txn ref bubbles up to the order-create
 * retry loop (which regenerates everything).
 */
export async function createPaymentForOrder(
  tx: Prisma.TransactionClient,
  args: {
    orderId: string;
    amount: number;
    method: { id: string; name: string; channel: PaymentChannel } | null;
  },
): Promise<void> {
  const channel: PaymentChannel = args.method?.channel ?? "STORE";
  const methodName = args.method?.name ?? "Pay at store";
  await tx.payment.create({
    data: {
      transactionRef: generateTxnRef(),
      orderId: args.orderId,
      methodId: args.method?.id ?? null,
      methodName,
      channel,
      amount: args.amount,
      status: "PENDING",
      events: { create: { status: "PENDING", byEmail: "customer", note: "Order placed" } },
    },
  });
}

export type OrderPaymentView = {
  status: PaymentStatus;
  channel: PaymentChannel;
  amount: number;
  methodName: string;
  method: PublicPaymentMethod | null;
  referenceNote: string | null;
  proofImageUrl: string | null;
};

export async function getOrderPayment(orderNumber: string): Promise<OrderPaymentView | null> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payment: { include: { method: true } } },
  });
  const p = order?.payment;
  if (!p) return null;
  return {
    status: p.status,
    channel: p.channel,
    amount: Number(p.amount),
    methodName: p.methodName,
    method: p.method
      ? {
          id: p.method.id,
          name: p.method.name,
          kind: p.method.kind,
          channel: p.method.channel,
          accountName: p.method.accountName,
          accountNumber: p.method.accountNumber,
          instructions: p.method.instructions,
          qrImageUrl: imageUrl(p.method.qrImageId),
        }
      : null,
    referenceNote: p.referenceNote,
    proofImageUrl: imageUrl(p.proofImageId),
  };
}

/** Customer uploads/updates their payment proof. Never auto-verifies. */
export async function submitPaymentProof(
  orderNumber: string,
  proofImageId: string,
  referenceNote: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payment: true },
  });
  const payment = order?.payment;
  if (!payment) return { ok: false, error: "No payment is attached to this order." };
  if (payment.channel !== "ONLINE") {
    return { ok: false, error: "This order is settled in store — no proof needed." };
  }
  if (payment.status === "VERIFIED") {
    return { ok: false, error: "This payment has already been verified." };
  }
  const note = referenceNote?.trim().slice(0, 120) || null;
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      proofImageId,
      referenceNote: note,
      status: "SUBMITTED",
      events: {
        create: { status: "SUBMITTED", byEmail: "customer", note: note ? `Ref: ${note}` : "Proof uploaded" },
      },
    },
  });
  return { ok: true };
}

// ── Admin ────────────────────────────────────────────────────────────────

export type AdminPaymentMethod = {
  id: string;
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

export async function getAdminPaymentMethods(): Promise<AdminPaymentMethod[]> {
  const rows = await prisma.paymentMethod.findMany({
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((m) => ({
    id: m.id,
    name: m.name,
    kind: m.kind,
    channel: m.channel,
    accountName: m.accountName,
    accountNumber: m.accountNumber,
    instructions: m.instructions,
    qrImageId: m.qrImageId,
    isActive: m.isActive,
    priority: m.priority,
  }));
}

export type ReviewPayment = {
  id: string;
  transactionRef: string;
  orderNumber: string;
  customerName: string;
  methodName: string;
  amount: number;
  status: PaymentStatus;
  referenceNote: string | null;
  proofImageUrl: string | null;
  createdAt: string;
};

/** Online payments needing attention (submitted / pending / rejected). */
export async function getPaymentsForReview(): Promise<ReviewPayment[]> {
  const rows = await prisma.payment.findMany({
    where: { channel: "ONLINE" },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: { order: true },
    take: 100,
  });
  return rows.map((p) => ({
    id: p.id,
    transactionRef: p.transactionRef,
    orderNumber: p.order.orderNumber,
    customerName: p.order.customerName,
    methodName: p.methodName,
    amount: Number(p.amount),
    status: p.status,
    referenceNote: p.referenceNote,
    proofImageUrl: imageUrl(p.proofImageId),
    createdAt: p.createdAt.toISOString(),
  }));
}
