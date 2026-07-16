"use client";

import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import type { ReservationStatus } from "@prisma/client";
import type { ReservationView } from "@/lib/reservations";
import { useToast } from "./Toast";
import { setReservationStatus } from "@/app/admin/reservations/actions";
import { cn } from "@/lib/utils";

const statusTone: Record<string, string> = {
  PENDING: "bg-gold/30 text-coffee",
  CONFIRMED: "bg-green-100 text-green-700",
  SEATED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-espresso/10 text-espresso/60",
  CANCELLED: "bg-red-100 text-red-700",
};
const statusLabel: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  SEATED: "Seated",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function ReservationTable({
  reservations,
  canCancel,
}: {
  reservations: ReservationView[];
  canCancel: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (res.ok) router.refresh();
      else toast("error", res.error || "Failed");
    });

  const set = (id: string, status: ReservationStatus) =>
    run(() => setReservationStatus(id, status));

  const upcoming = reservations.filter(
    (r) => r.status !== "CANCELLED" && r.status !== "COMPLETED",
  ).length;

  return (
    <div className="p-6 sm:p-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">
            Reservations
          </h1>
          <p className="mt-1 text-sm text-espresso/60">{upcoming} upcoming</p>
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

      <div className="space-y-3">
        {reservations.length === 0 && (
          <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
            No reservations yet.
          </p>
        )}

        {reservations.map((r) => (
          <div
            key={r.id}
            className={cn(
              "flex flex-wrap items-center gap-4 rounded-2xl border border-coffee/10 bg-cream/40 p-4",
              (r.status === "CANCELLED" || r.status === "COMPLETED") && "opacity-60",
            )}
          >
            <div className="w-44 shrink-0">
              <p className="font-medium text-espresso">{r.dateLabel}</p>
              <p className="text-xs text-espresso/50">{r.reference}</p>
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-espresso">
                {r.customerName}
                <span className="text-espresso/50"> · {r.partySize} guests</span>
              </p>
              <p className="truncate text-xs text-espresso/50">
                {[r.customerPhone, r.customerEmail].filter(Boolean).join(" · ") || "—"}
                {r.notes ? ` · ${r.notes}` : ""}
              </p>
            </div>

            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                statusTone[r.status] ?? "bg-cream text-espresso/60",
              )}
            >
              {statusLabel[r.status] ?? r.status}
            </span>

            <div className="flex gap-2">
              {r.status === "PENDING" && (
                <ActionBtn disabled={pending} onClick={() => set(r.id, "CONFIRMED")}>
                  Confirm
                </ActionBtn>
              )}
              {r.status === "CONFIRMED" && (
                <ActionBtn disabled={pending} onClick={() => set(r.id, "SEATED")}>
                  Seat
                </ActionBtn>
              )}
              {r.status === "SEATED" && (
                <ActionBtn disabled={pending} onClick={() => set(r.id, "COMPLETED")}>
                  Complete
                </ActionBtn>
              )}
              {canCancel && (r.status === "PENDING" || r.status === "CONFIRMED") && (
                <ActionBtn ghost disabled={pending} onClick={() => set(r.id, "CANCELLED")}>
                  Cancel
                </ActionBtn>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActionBtn({
  children,
  onClick,
  disabled,
  ghost,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  ghost?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "h-9 rounded-full px-4 text-sm font-medium transition-colors disabled:opacity-50",
        ghost ? "text-espresso/60 hover:bg-cream" : "bg-espresso text-ivory hover:bg-coffee",
      )}
    >
      {children}
    </button>
  );
}
