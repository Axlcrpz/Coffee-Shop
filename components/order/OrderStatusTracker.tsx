"use client";

import { Fragment, useEffect, useState } from "react";
import { Check, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "PLACED", label: "Placed" },
  { key: "BREWING", label: "Brewing" },
  { key: "READY", label: "Ready" },
];

const MESSAGES: Record<string, string> = {
  PLACED: "Order received — we'll start brewing shortly.",
  BREWING: "We're brewing your order now.",
  READY: "Your order is ready! Come grab it at the counter.",
  COMPLETED: "Order completed. Thanks for visiting!",
  CANCELLED: "This order was cancelled. Please reach out if that's unexpected.",
};

const POLL_MS = 6000;

export function OrderStatusTracker({
  orderNumber,
  initialStatus,
}: {
  orderNumber: string;
  initialStatus: string;
}) {
  const [status, setStatus] = useState(initialStatus);

  useEffect(() => {
    if (status === "COMPLETED" || status === "CANCELLED") return;

    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/orders/${orderNumber}/status`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { status?: string };
        if (active && data.status) setStatus(data.status);
      } catch {
        /* transient network error — try again next tick */
      }
    };

    const id = setInterval(poll, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [orderNumber, status]);

  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-ivory px-4 py-4 text-espresso/80">
        <XCircle className="text-red-600" size={22} />
        <p className="text-sm">{MESSAGES.CANCELLED}</p>
      </div>
    );
  }

  const isCompleted = status === "COMPLETED";
  const currentIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <div>
      <p className="mb-6 text-center text-sm text-espresso/70">{MESSAGES[status] ?? status}</p>

      <div className="flex items-start">
        {STEPS.map((step, i) => {
          const done = isCompleted || i < currentIndex;
          const active = !isCompleted && i === currentIndex;
          const connectorDone = isCompleted || i < currentIndex;

          return (
            <Fragment key={step.key}>
              <div className="flex flex-col items-center gap-2">
                <span
                  className={cn(
                    "grid h-10 w-10 place-items-center rounded-full border transition-colors",
                    done
                      ? "border-coffee bg-coffee text-ivory"
                      : active
                        ? "border-coffee text-coffee"
                        : "border-coffee/20 text-espresso/30",
                  )}
                >
                  {done ? (
                    <Check size={18} />
                  ) : active ? (
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coffee/50" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-coffee" />
                    </span>
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-current" />
                  )}
                </span>
                <span
                  className={cn(
                    "text-xs",
                    done || active ? "text-espresso" : "text-espresso/40",
                  )}
                >
                  {step.label}
                </span>
              </div>

              {i < STEPS.length - 1 && (
                <div
                  className={cn(
                    "mt-5 h-px flex-1 transition-colors",
                    connectorDone ? "bg-coffee" : "bg-coffee/15",
                  )}
                />
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
