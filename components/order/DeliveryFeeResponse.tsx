"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { respondToDeliveryFee } from "@/app/order/actions";

export function DeliveryFeeResponse({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const respond = async (approve: boolean) => {
    setBusy(true);
    setError(null);
    const res = await respondToDeliveryFee({ orderNumber, approve });
    if (res.ok) router.refresh();
    else {
      setError(res.error);
      setBusy(false);
    }
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => respond(true)}
        className="rounded-full bg-espresso px-5 py-2 text-sm font-medium text-ivory hover:bg-coffee disabled:opacity-60"
      >
        Approve fee
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => respond(false)}
        className="rounded-full border border-coffee/20 px-5 py-2 text-sm text-espresso/70 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
      >
        Decline
      </button>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
