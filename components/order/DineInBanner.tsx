"use client";

import { useEffect } from "react";
import { Utensils } from "lucide-react";
import { TABLE_STORAGE_KEY } from "@/lib/cart";

// Captures the table number from a scanned QR (`/order?table=N`) so it survives
// the trip to checkout, and shows a dine-in badge.
export function DineInBanner({ table }: { table: string }) {
  useEffect(() => {
    try {
      sessionStorage.setItem(TABLE_STORAGE_KEY, table);
    } catch {
      /* sessionStorage unavailable */
    }
  }, [table]);

  return (
    <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-espresso px-4 py-2 text-sm font-medium text-ivory">
      <Utensils size={14} /> Dine-in · Table {table}
    </div>
  );
}
