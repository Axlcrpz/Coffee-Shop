"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCart } from "@/components/order/CartProvider";
import { placeOrder } from "@/app/order/actions";
import { TABLE_STORAGE_KEY, type PlaceOrderInput } from "@/lib/cart";
import { REDEEM_STEP, discountForPoints, maxRedeemablePoints } from "@/lib/loyalty";
import type { PublicPaymentMethod } from "@/lib/payments";
import { brand } from "@/lib/brand";
import { Container } from "@/components/ui/Container";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export default function CheckoutPage() {
  const { items, subtotal, clear, hydrated } = useCart();
  const router = useRouter();

  const [type, setType] = useState<"PICKUP" | "DINE_IN" | "DELIVERY">("PICKUP");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryLandmark, setDeliveryLandmark] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [table, setTable] = useState<string | null>(null);
  const [points, setPoints] = useState<number | null>(null);
  const [usePoints, setUsePoints] = useState(false);
  const [methods, setMethods] = useState<PublicPaymentMethod[]>([]);
  const [methodId, setMethodId] = useState<string | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);

  // Load the signed-in member's point balance (if any) for redemption.
  useEffect(() => {
    let active = true;
    fetch("/api/account/loyalty")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        setAuthed(Boolean(d?.authenticated));
        if (d?.authenticated) setPoints(Number(d.points) || 0);
      })
      .catch(() => {
        if (active) setAuthed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load active payment methods.
  useEffect(() => {
    let active = true;
    fetch("/api/payments/methods")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && Array.isArray(d?.methods)) {
          setMethods(d.methods as PublicPaymentMethod[]);
          setMethodId((cur) => cur ?? d.methods[0]?.id ?? null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      const t = sessionStorage.getItem(TABLE_STORAGE_KEY);
      if (t) {
        setTable(t);
        setType("DINE_IN");
      }
    } catch {
      /* sessionStorage unavailable */
    }
  }, []);

  if (!hydrated) return null;

  if (items.length === 0) {
    return (
      <Container className="py-24 text-center">
        <p className="text-espresso/70">Your cart is empty.</p>
        <Link
          href="/order"
          className="mt-4 inline-block text-coffee underline-offset-4 hover:underline"
        >
          Back to the menu
        </Link>
      </Container>
    );
  }

  const availablePoints = points ?? 0;
  const redeemable = maxRedeemablePoints(availablePoints, subtotal);
  const canRedeem = redeemable >= REDEEM_STEP;
  const redeemPoints = usePoints && canRedeem ? redeemable : 0;
  const discount = discountForPoints(redeemPoints);
  const total = Math.max(0, subtotal - discount);
  const selectedMethod = methods.find((m) => m.id === methodId) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (type === "DELIVERY" && !table && !deliveryAddress.trim()) {
      setError("Please enter your delivery address.");
      return;
    }
    setSubmitting(true);
    setError(null);

    const payload: PlaceOrderInput = {
      customerName: name,
      customerPhone: phone || undefined,
      customerEmail: email || undefined,
      type,
      tableNumber: table || undefined,
      notes: notes || undefined,
      deliveryAddress: deliveryAddress || undefined,
      deliveryLandmark: deliveryLandmark || undefined,
      deliveryInstructions: deliveryInstructions || undefined,
      items: items.map((i) => ({
        productSlug: i.productSlug,
        optionIds: i.optionIds,
        quantity: i.quantity,
        note: i.note,
      })),
      redeemPoints: redeemPoints || undefined,
      paymentMethodId: methodId ?? undefined,
    };

    const res = await placeOrder(payload);
    if (res.ok) {
      clear();
      try {
        sessionStorage.removeItem(TABLE_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      router.push(`/order/${res.orderNumber}`);
    } else {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <Link
        href="/order"
        className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
      >
        <ArrowLeft size={16} /> Back to menu
      </Link>
      <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tightest text-espresso">
        Checkout
      </h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-5">
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-3">
          {authed === false && (
            <p className="rounded-xl bg-gold/10 px-4 py-3 text-sm text-espresso/70">
              <Link
                href="/account/login?next=/order/checkout"
                className="font-medium text-coffee underline-offset-4 hover:underline"
              >
                Sign in
              </Link>{" "}
              to earn Brew Circle points — or just continue as a guest.
            </p>
          )}
          <div>
            <p className="mb-2 text-sm font-medium text-espresso">How would you like it?</p>
            {table ? (
              <div className="rounded-xl border border-espresso bg-espresso px-4 py-3 text-sm text-ivory">
                Dine-in · Table {table}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {(["PICKUP", "DINE_IN", "DELIVERY"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-sm transition-colors",
                      type === t
                        ? "border-espresso bg-espresso text-ivory"
                        : "border-coffee/20 text-espresso/70 hover:border-coffee/50",
                    )}
                  >
                    {t === "PICKUP" ? "Pickup" : t === "DINE_IN" ? "Dine-in" : "Delivery"}
                  </button>
                ))}
              </div>
            )}
          </div>

          {type === "DELIVERY" && !table && (
            <div className="space-y-4 rounded-2xl border border-coffee/15 bg-cream/30 p-5">
              <div>
                <label htmlFor="addr" className="mb-2 block text-sm font-medium text-espresso">
                  Delivery address <span className="text-coffee">*</span>
                </label>
                <textarea
                  id="addr"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  rows={2}
                  className={inputClass}
                  placeholder="House/unit, street, barangay, city"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  value={deliveryLandmark}
                  onChange={(e) => setDeliveryLandmark(e.target.value)}
                  className={inputClass}
                  placeholder="Landmark (optional)"
                />
                <input
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  className={inputClass}
                  placeholder="Instructions (e.g. ring the bell)"
                />
              </div>
              <p className="text-xs text-espresso/50">
                A rider will confirm the delivery fee after you order — you&apos;ll approve it before
                we prepare it.
              </p>
            </div>
          )}

          <div>
            <label htmlFor="name" className="mb-2 block text-sm font-medium text-espresso">
              Name <span className="text-coffee">*</span>
            </label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className={inputClass}
              required
            />
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="phone" className="mb-2 block text-sm font-medium text-espresso">
                Phone <span className="text-espresso/40">(optional)</span>
              </label>
              <input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={brand.contact.phone}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-espresso">
                Email <span className="text-espresso/40">(optional)</span>
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="notes" className="mb-2 block text-sm font-medium text-espresso">
              Notes <span className="text-espresso/40">(optional)</span>
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Less ice, oat milk, name on the cup…"
              rows={3}
              className={inputClass}
            />
          </div>

          {methods.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-espresso">Payment</p>
              <div className="space-y-2">
                {methods.map((m) => (
                  <label
                    key={m.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
                      methodId === m.id
                        ? "border-espresso bg-espresso/5"
                        : "border-coffee/20 hover:border-coffee/50",
                    )}
                  >
                    <input
                      type="radio"
                      name="payment"
                      checked={methodId === m.id}
                      onChange={() => setMethodId(m.id)}
                      className="accent-espresso"
                    />
                    <span className="flex-1 text-espresso">{m.name}</span>
                    <span className="text-xs text-espresso/50">
                      {m.channel === "ONLINE" ? "Pay online" : "Pay at store"}
                    </span>
                  </label>
                ))}
              </div>
              {selectedMethod?.channel === "ONLINE" && (
                <p className="mt-2 text-xs text-espresso/50">
                  You&apos;ll see the payment details and upload your receipt on the next screen.
                </p>
              )}
            </div>
          )}

          {canRedeem && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gold/40 bg-gold/5 px-4 py-3">
              <input
                type="checkbox"
                checked={usePoints}
                onChange={(e) => setUsePoints(e.target.checked)}
                className="mt-1 h-4 w-4 accent-espresso"
              />
              <span className="text-sm text-espresso">
                Redeem <strong>{redeemable} points</strong> for{" "}
                <strong>
                  −{brand.currency}
                  {discountForPoints(redeemable)}
                </strong>
                <span className="block text-xs text-espresso/50">
                  You have {availablePoints} points · redeemed in steps of {REDEEM_STEP}.
                </span>
              </span>
            </label>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-14 w-full items-center justify-center rounded-full bg-espresso px-8 text-base font-medium text-ivory shadow-soft transition-all duration-300 hover:bg-coffee hover:shadow-lift disabled:opacity-60"
          >
            {submitting ? "Placing order…" : `Place order · ${brand.currency}${total}`}
          </button>
        </form>

        <aside className="lg:col-span-2">
          <div className="rounded-3xl border border-coffee/10 bg-cream p-7">
            <h2 className="font-serif text-xl font-semibold text-espresso">Order summary</h2>
            <ul className="mt-5 space-y-4">
              {items.map((item) => (
                <li key={item.key} className="flex justify-between gap-4 text-sm">
                  <span className="text-espresso/80">
                    {item.quantity}× {item.productName}
                    {item.options.length > 0 && (
                      <span className="block text-xs text-espresso/40">
                        {item.options.map((o) => o.name).join(", ")}
                      </span>
                    )}
                    {item.note && (
                      <span className="block text-xs italic text-espresso/40">“{item.note}”</span>
                    )}
                  </span>
                  <span className="shrink-0 font-serif text-espresso">
                    {brand.currency}
                    {item.unitPrice * item.quantity}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between border-t border-coffee/10 pt-4">
              <span className="text-espresso/70">Subtotal</span>
              <span className="font-serif text-xl text-espresso">
                {brand.currency}
                {subtotal}
              </span>
            </div>
            {discount > 0 && (
              <>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-espresso/60">Loyalty discount</span>
                  <span className="text-espresso/60">
                    −{brand.currency}
                    {discount}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-coffee/10 pt-3">
                  <span className="text-espresso/70">Total</span>
                  <span className="font-serif text-xl text-espresso">
                    {brand.currency}
                    {total}
                  </span>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </Container>
  );
}
