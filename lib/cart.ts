// Client-side cart types + helpers. No server imports — safe in client bundles.

export type CartOption = {
  groupId: string;
  groupName: string;
  name: string;
  price: number;
  pricingMode: "ABSOLUTE" | "ADD";
};

export type CartItem = {
  /** Stable identity: same product + same options + same note collapses. */
  key: string;
  productSlug: string;
  productName: string;
  options: CartOption[];
  /** IDs of the selected options — the server's source of truth for pricing. */
  optionIds: string[];
  /** Optional per-item request ("less sugar", "no onions"). */
  note?: string;
  /** Display only — the server recomputes from the DB. */
  unitPrice: number;
  quantity: number;
};

export function cartItemKey(productSlug: string, optionIds: string[], note?: string): string {
  return `${productSlug}|${[...optionIds].sort().join(",")}|${(note ?? "").trim().toLowerCase()}`;
}

export function cartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}

// ── Payload sent to the placeOrder server action (client → server) ──────────
// Kept here (not in actions.ts) because a "use server" file may only export
// async functions.

export type PlaceOrderItem = {
  productSlug: string;
  optionIds: string[];
  quantity: number;
  note?: string;
};

export type FulfillmentChoice = "PICKUP" | "DINE_IN" | "DELIVERY";

export type PlaceOrderInput = {
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  type: FulfillmentChoice;
  tableNumber?: string;
  notes?: string;
  // Delivery (required when type = DELIVERY).
  deliveryAddress?: string;
  deliveryLandmark?: string;
  deliveryInstructions?: string;
  items: PlaceOrderItem[];
  /** Loyalty points the signed-in member wants to redeem (server clamps it). */
  redeemPoints?: number;
  /** Chosen payment method id (from the active list); omitted = pay at store. */
  paymentMethodId?: string;
};

export type PlaceOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; error: string };

/** sessionStorage key carrying the table number across the QR order flow. */
export const TABLE_STORAGE_KEY = "bfh.table";
