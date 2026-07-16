"use server";

import { prisma } from "@/lib/prisma";
import type { PlaceOrderInput, PlaceOrderResult } from "@/lib/cart";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { clampRedeem, discountForPoints, pointsForOrder } from "@/lib/loyalty";
import { revalidatePath } from "next/cache";
import { sendOrderConfirmation } from "@/lib/email";
import { createPaymentForOrder, submitPaymentProof } from "@/lib/payments";
import { priceLine } from "@/lib/pricing";

function generateOrderNumber(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BFH-${date}-${rand}`;
}

/**
 * Place an order. Prices are recomputed from the database — the client cart is
 * treated as an untrusted request, never as the source of truth for money.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (!input.customerName?.trim()) return { ok: false, error: "Please enter your name." };
  if (!input.items?.length) return { ok: false, error: "Your cart is empty." };
  if (input.type !== "PICKUP" && input.type !== "DINE_IN" && input.type !== "DELIVERY") {
    return { ok: false, error: "Please choose a fulfilment option." };
  }

  // Load authoritative product + option data. The client cart is untrusted:
  // every price is recomputed here from the database.
  const slugs = Array.from(new Set(input.items.map((i) => i.productSlug)));
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs }, isAvailable: true, isArchived: false },
    include: { optionGroups: { include: { options: true } } },
  });
  const productBySlug = new Map(products.map((p) => [p.slug, p]));

  const lineItems: {
    productId: string;
    productName: string;
    variantName: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    note: string | null;
  }[] = [];
  let subtotal = 0;
  // Quantity to decrement per stock-tracked option id.
  const stockNeeds = new Map<string, { need: number; name: string }>();

  for (const item of input.items) {
    const product = productBySlug.get(item.productSlug);
    if (!product) return { ok: false, error: "An item in your cart is no longer available." };

    const quantity = Math.max(1, Math.floor(item.quantity));

    // Price via the pure engine (single source of truth, in display order).
    const priced = priceLine(
      {
        name: product.name,
        basePrice: Number(product.basePrice),
        optionGroups: product.optionGroups
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((g) => ({
            id: g.id,
            name: g.name,
            pricingMode: g.pricingMode,
            required: g.required,
            minSelect: g.minSelect,
            maxSelect: g.maxSelect,
            options: g.options
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((o) => ({
                id: o.id,
                name: o.name,
                price: Number(o.price),
                isAvailable: o.isAvailable,
                stock: o.stock,
              })),
          })),
      },
      item.optionIds ?? [],
    );
    if (!priced.ok) return priced;

    const lineTotal = priced.line.unitPrice * quantity;
    subtotal += lineTotal;

    for (const opt of priced.line.selected) {
      if (opt.stock !== null) {
        const cur = stockNeeds.get(opt.id);
        stockNeeds.set(opt.id, { need: (cur?.need ?? 0) + quantity, name: opt.name });
      }
    }

    lineItems.push({
      productId: product.id,
      productName: priced.line.descriptor,
      variantName: priced.line.variantName,
      unitPrice: priced.line.unitPrice,
      quantity,
      lineTotal,
      note: item.note?.trim().slice(0, 200) || null,
    });
  }

  const tableNumber = input.tableNumber?.trim() || null;
  // A table QR always implies dine-in.
  const orderType = tableNumber ? "DINE_IN" : input.type;
  const isDelivery = orderType === "DELIVERY";
  const deliveryAddress = isDelivery ? input.deliveryAddress?.trim() || null : null;
  if (isDelivery && !deliveryAddress) {
    return { ok: false, error: "Please enter your delivery address." };
  }
  const deliveryLandmark = isDelivery ? input.deliveryLandmark?.trim() || null : null;
  const deliveryInstructions = isDelivery ? input.deliveryInstructions?.trim() || null : null;
  // Link to the signed-in customer (if any) for loyalty earn + redemption.
  const customer = await getCurrentCustomer();
  const requestedRedeem = customer ? Math.floor(Number(input.redeemPoints) || 0) : 0;

  // Resolve the chosen payment method (must be active). Null = pay at store.
  const selectedMethod = input.paymentMethodId
    ? await prisma.paymentMethod.findFirst({
        where: { id: input.paymentMethodId, isActive: true },
        select: { id: true, name: true, channel: true },
      })
    : null;

  // Create the order, retrying if the random order number collides. Loyalty
  // redemption + earning happen in the same transaction as the order so the
  // member's balance can never drift from what was actually charged.
  for (let attempt = 0; attempt < 5; attempt++) {
    const orderNumber = generateOrderNumber();
    try {
      const created = await prisma.$transaction(async (tx) => {
        // Decrement stock-tracked options atomically; refuse to oversell. The
        // conditional update (stock >= need) makes this race-safe.
        for (const [optionId, { need, name }] of stockNeeds) {
          const res = await tx.option.updateMany({
            where: { id: optionId, stock: { gte: need } },
            data: { stock: { decrement: need } },
          });
          if (res.count === 0) throw new Error(`STOCK:${name}`);
        }

        let pointsRedeemed = 0;
        let discount = 0;
        if (customer && requestedRedeem > 0) {
          const fresh = await tx.customer.findUnique({
            where: { id: customer.id },
            select: { points: true },
          });
          pointsRedeemed = clampRedeem(requestedRedeem, fresh?.points ?? 0, subtotal);
          discount = discountForPoints(pointsRedeemed);
        }
        const total = Math.max(0, subtotal - discount);

        const order = await tx.order.create({
          data: {
            orderNumber,
            status: "PLACED",
            type: orderType,
            customerName: input.customerName.trim(),
            customerPhone: input.customerPhone?.trim() || null,
            customerEmail: input.customerEmail?.trim() || null,
            tableNumber,
            deliveryAddress,
            deliveryLandmark,
            deliveryInstructions,
            deliveryStatus: isDelivery ? "AWAITING_RIDER" : null,
            customerId: customer?.id ?? null,
            notes: input.notes?.trim() || null,
            subtotal,
            discount,
            pointsRedeemed,
            total,
            items: { create: lineItems },
          },
        });

        if (customer) {
          const earned = pointsForOrder(total);
          const net = earned - pointsRedeemed;
          if (net !== 0 || earned !== 0) {
            await tx.customer.update({
              where: { id: customer.id },
              data: {
                points: { increment: net },
                lifetimePoints: { increment: earned },
              },
            });
          }
        }

        // Attach a payment (amount bound to the server-computed total).
        await createPaymentForOrder(tx, {
          orderId: order.id,
          amount: total,
          method: selectedMethod,
        });
        return order;
      });

      // Fire the confirmation email (never blocks success on email failure).
      const email = created.customerEmail;
      if (email) {
        await sendOrderConfirmation({
          to: email,
          orderNumber: created.orderNumber,
          customerName: created.customerName,
          items: lineItems.map((l) => ({
            label: l.productName,
            quantity: l.quantity,
            lineTotal: l.lineTotal,
          })),
          subtotal: Number(created.subtotal),
          discount: Number(created.discount),
          total: Number(created.total),
          type: created.type,
          tableNumber: created.tableNumber,
        });
      }
      return { ok: true, orderNumber: created.orderNumber };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.startsWith("STOCK:")) {
        return { ok: false, error: `Sorry, "${message.slice(6)}" just sold out. Please adjust your order.` };
      }
      const code = (error as { code?: string }).code;
      if (code === "P2002" && attempt < 4) continue; // unique collision — retry
      console.error("[placeOrder] failed:", error);
      return { ok: false, error: "Something went wrong placing your order. Please try again." };
    }
  }

  return { ok: false, error: "Could not generate an order number. Please try again." };
}

/**
 * Customer uploads a payment proof for an online order. Public (no staff auth),
 * but guarded: an image is only created for an order that actually has an
 * unverified online payment, so it can't be used to dump images into the DB.
 */
export async function submitProof(input: {
  orderNumber: string;
  dataUrl: string;
  referenceNote?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const orderNumber = input.orderNumber?.trim();
  if (!orderNumber) return { ok: false, error: "Missing order." };

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { payment: true },
  });
  const payment = order?.payment;
  if (!payment) return { ok: false, error: "No payment is attached to this order." };
  if (payment.channel !== "ONLINE") return { ok: false, error: "This order is settled in store." };
  if (payment.status === "VERIFIED") return { ok: false, error: "This payment is already verified." };

  const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(input.dataUrl ?? "");
  if (!match) return { ok: false, error: "Please choose a valid image." };
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0) return { ok: false, error: "That image looks empty." };
  if (buffer.length > 3 * 1024 * 1024) return { ok: false, error: "Image is too large (max 3MB)." };

  const image = await prisma.image.create({
    data: { data: buffer, mimeType: match[1], sizeBytes: buffer.length },
  });
  const res = await submitPaymentProof(orderNumber, image.id, input.referenceNote ?? null);
  if (!res.ok) return res;
  revalidatePath(`/order/${orderNumber}`);
  return { ok: true };
}

/** Customer approves or declines the delivery fee staff proposed. Public. */
export async function respondToDeliveryFee(input: {
  orderNumber: string;
  approve: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const orderNumber = input.orderNumber?.trim();
  if (!orderNumber) return { ok: false, error: "Missing order." };
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order || order.type !== "DELIVERY") return { ok: false, error: "No delivery to update." };
  if (order.deliveryStatus !== "FEE_PROPOSED") {
    return { ok: false, error: "This delivery fee can no longer be changed." };
  }
  await prisma.order.update({
    where: { id: order.id },
    data: input.approve
      ? { deliveryStatus: "FEE_APPROVED" }
      : { deliveryStatus: "CANCELLED", status: "CANCELLED" },
  });
  revalidatePath(`/order/${orderNumber}`);
  return { ok: true };
}
