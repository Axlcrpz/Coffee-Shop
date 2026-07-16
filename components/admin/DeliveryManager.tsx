"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin, Phone } from "lucide-react";
import type { DeliveryOrderView } from "@/lib/deliveries";
import { advanceDelivery, cancelDelivery, setDeliveryFee } from "@/app/admin/deliveries/actions";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";

const statusLabel: Record<string, string> = {
  AWAITING_RIDER: "Awaiting rider",
  FEE_PROPOSED: "Fee proposed",
  FEE_APPROVED: "Fee approved",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
};
const nextLabel: Record<string, string> = {
  FEE_APPROVED: "Start preparing",
  PREPARING: "Out for delivery",
  OUT_FOR_DELIVERY: "Mark delivered",
};
const badgeStyle: Record<string, string> = {
  AWAITING_RIDER: "bg-espresso/10 text-espresso/60",
  FEE_PROPOSED: "bg-gold/30 text-coffee",
  FEE_APPROVED: "bg-blue-100 text-blue-700",
  PREPARING: "bg-blue-100 text-blue-700",
  OUT_FOR_DELIVERY: "bg-green-100 text-green-700",
};

const input =
  "rounded-lg border border-coffee/20 bg-ivory px-3 py-2 text-sm text-espresso focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function DeliveryManager({ orders }: { orders: DeliveryOrderView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [fees, setFees] = useState<Record<string, string>>({});
  const [riders, setRiders] = useState<Record<string, string>>({});

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => {
    const res = await fn();
    if (res.ok) {
      toast("success", msg);
      router.refresh();
    } else {
      toast("error", res.error || "Failed");
    }
  };

  const propose = (o: DeliveryOrderView) => {
    const fee = Number(fees[o.id] ?? (o.deliveryFee ?? ""));
    if (!Number.isFinite(fee) || fee < 0) {
      toast("error", "Enter a valid fee.");
      return;
    }
    act(
      () => setDeliveryFee(o.id, fee, riders[o.id] ?? o.riderName ?? ""),
      "Fee sent to the customer for approval.",
    );
  };

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Deliveries</h1>
      <p className="mt-1 text-sm text-espresso/60">
        Quote a delivery fee, then track each order to the door.
      </p>

      <div className="mt-6 space-y-4">
        {orders.length === 0 && (
          <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
            No active deliveries.
          </p>
        )}
        {orders.map((o) => {
          const canQuote = o.deliveryStatus === "AWAITING_RIDER" || o.deliveryStatus === "FEE_PROPOSED";
          const advanceTo = nextLabel[o.deliveryStatus];
          return (
            <div key={o.id} className="rounded-2xl border border-coffee/10 bg-cream/40 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
                        badgeStyle[o.deliveryStatus] ?? "bg-espresso/10 text-espresso/60",
                      )}
                    >
                      {statusLabel[o.deliveryStatus] ?? o.deliveryStatus}
                    </span>
                    <span className="font-medium text-espresso">Order {o.orderNumber}</span>
                    <span className="text-xs text-espresso/50">{o.itemCount} item(s)</span>
                  </div>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-espresso/70">
                    <MapPin size={14} className="mt-0.5 shrink-0 text-coffee" />
                    <span>
                      {o.address}
                      {o.landmark ? ` · ${o.landmark}` : ""}
                      {o.instructions ? (
                        <span className="block text-xs italic text-espresso/50">{o.instructions}</span>
                      ) : null}
                    </span>
                  </p>
                  <p className="mt-1 text-sm text-espresso/60">
                    {o.customerName}
                    {o.customerPhone ? (
                      <span className="ml-2 inline-flex items-center gap-1">
                        <Phone size={12} /> {o.customerPhone}
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-serif text-lg text-espresso">
                    {brand.currency}
                    {o.total}
                  </p>
                  {o.deliveryFee !== null && (
                    <p className="text-xs text-espresso/50">+ {brand.currency}{o.deliveryFee} delivery</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {canQuote && (
                  <>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-espresso/40">{brand.currency}</span>
                      <input
                        className={cn(input, "w-24")}
                        inputMode="decimal"
                        placeholder="fee"
                        value={fees[o.id] ?? (o.deliveryFee !== null ? String(o.deliveryFee) : "")}
                        onChange={(e) => setFees((f) => ({ ...f, [o.id]: e.target.value }))}
                      />
                    </div>
                    <input
                      className={cn(input, "w-32")}
                      placeholder="Rider (optional)"
                      value={riders[o.id] ?? o.riderName ?? ""}
                      onChange={(e) => setRiders((r) => ({ ...r, [o.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      onClick={() => propose(o)}
                      className="rounded-full bg-espresso px-4 py-2 text-sm font-medium text-ivory hover:bg-coffee"
                    >
                      {o.deliveryStatus === "FEE_PROPOSED" ? "Update fee" : "Propose fee"}
                    </button>
                    {o.deliveryStatus === "FEE_PROPOSED" && (
                      <span className="text-xs text-espresso/50">Waiting for customer approval…</span>
                    )}
                  </>
                )}

                {advanceTo && (
                  <button
                    type="button"
                    onClick={() => act(() => advanceDelivery(o.id), `${advanceTo} ✓`)}
                    className="inline-flex items-center gap-1 rounded-full bg-espresso px-4 py-2 text-sm font-medium text-ivory hover:bg-coffee"
                  >
                    {advanceTo} <ArrowRight size={14} />
                  </button>
                )}

                <ConfirmButton
                  className="rounded-full border border-coffee/20 px-4 py-2 text-sm text-espresso/60 hover:bg-red-50 hover:text-red-600"
                  title={`Cancel delivery ${o.orderNumber}?`}
                  confirmLabel="Cancel it"
                  onConfirm={() => act(() => cancelDelivery(o.id), "Delivery cancelled.")}
                >
                  Cancel
                </ConfirmButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
