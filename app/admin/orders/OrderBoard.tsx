"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Clock, RefreshCw, X } from "lucide-react";
import type { OrderSummary } from "@/lib/orders";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { advanceOrder, cancelOrder } from "./actions";

const COLUMNS = [
  { status: "PLACED", title: "New", cta: "Start brewing" },
  { status: "BREWING", title: "Brewing", cta: "Mark ready" },
  { status: "READY", title: "Ready for pickup", cta: "Complete" },
] as const;

const typeLabel: Record<string, string> = {
  PICKUP: "Pickup",
  DINE_IN: "Dine-in",
  DELIVERY: "Delivery",
};

function relativeTime(fromMs: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - fromMs) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.round(minutes / 60)}h ago`;
}

export function OrderBoard({
  initialOrders,
  canCancel,
}: {
  initialOrders: OrderSummary[];
  canCancel: boolean;
}) {
  const router = useRouter();
  const [now, setNow] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setNow(Date.now());
    const clock = setInterval(() => setNow(Date.now()), 15_000);
    const poll = setInterval(() => router.refresh(), 10_000);
    return () => {
      clearInterval(clock);
      clearInterval(poll);
    };
  }, [router]);

  const run = (fn: () => Promise<unknown>) =>
    startTransition(async () => {
      await fn();
      router.refresh();
    });

  return (
    <div className="p-6 sm:p-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Orders</h1>
          <p className="mt-1 inline-flex items-center gap-2 text-sm text-espresso/60">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coffee/40" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-coffee" />
            </span>
            {initialOrders.length} active
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.refresh()}
          className="grid h-10 w-10 place-items-center rounded-full border border-coffee/20 text-espresso transition-colors hover:bg-cream"
          aria-label="Refresh"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const orders = initialOrders.filter((o) => o.status === col.status);
          return (
            <section key={col.status}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold text-espresso">{col.title}</h2>
                <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-espresso/60">
                  {orders.length}
                </span>
              </div>

              <div className="space-y-4">
                {orders.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-coffee/15 p-6 text-center text-sm text-espresso/40">
                    Nothing here.
                  </p>
                )}

                {orders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-coffee/10 bg-cream/50 p-5 shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-serif text-espresso">{order.orderNumber}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-espresso/50">
                        <Clock size={12} /> {now ? relativeTime(order.createdAt, now) : "—"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-espresso/70">
                      {order.customerName}
                      <span className="text-espresso/40">
                        {" · "}
                        {typeLabel[order.type] ?? order.type}
                        {order.tableNumber ? ` · Table ${order.tableNumber}` : ""}
                      </span>
                    </p>

                    <ul className="mt-3 space-y-1 text-sm text-espresso/80">
                      {order.items.map((item, i) => (
                        <li key={i}>
                          {item.quantity}× {item.productName}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-coffee/10 pt-4">
                      <span className="font-serif text-espresso">
                        {brand.currency}
                        {order.total}
                      </span>
                      <div className="flex items-center gap-2">
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => run(() => cancelOrder(order.id))}
                            disabled={pending}
                            aria-label="Cancel order"
                            className="grid h-9 w-9 place-items-center rounded-full text-espresso/40 transition-colors hover:bg-ivory hover:text-espresso disabled:opacity-50"
                          >
                            <X size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => run(() => advanceOrder(order.id))}
                          disabled={pending}
                          className="h-9 rounded-full bg-espresso px-4 text-sm font-medium text-ivory transition-all hover:bg-coffee disabled:opacity-50"
                        >
                          {col.cta}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
