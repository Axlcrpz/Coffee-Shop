"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import type { ReviewView } from "@/lib/reviews";
import { Stars } from "@/components/site/Stars";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";
import { deleteReview, setApproved, setHidden } from "@/app/admin/reviews/actions";
import { cn } from "@/lib/utils";

function statusOf(r: ReviewView): { label: string; tone: string } {
  if (!r.isApproved) return { label: "Pending", tone: "bg-gold/30 text-coffee" };
  if (r.isHidden) return { label: "Hidden", tone: "bg-espresso/10 text-espresso/60" };
  return { label: "Live", tone: "bg-green-100 text-green-700" };
}

export function ReviewModerator({ reviews }: { reviews: ReviewView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg?: string) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        if (msg) toast("success", msg);
        router.refresh();
      } else {
        toast("error", res.error || "Failed");
      }
    });

  const pendingCount = reviews.filter((r) => !r.isApproved).length;

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Reviews</h1>
      <p className="mt-1 text-sm text-espresso/60">
        {pendingCount} awaiting approval · {reviews.length} total
      </p>

      <div className="mt-6 space-y-3">
        {reviews.length === 0 && (
          <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
            No reviews yet.
          </p>
        )}

        {reviews.map((r) => {
          const status = statusOf(r);
          return (
            <div key={r.id} className="rounded-2xl border border-coffee/10 bg-cream/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Stars rating={r.rating} />
                  <p className="mt-2 text-sm leading-relaxed text-espresso/80">
                    &ldquo;{r.body}&rdquo;
                  </p>
                  <p className="mt-1 text-sm text-espresso/60">— {r.authorName}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium",
                    status.tone,
                  )}
                >
                  {status.label}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-coffee/10 pt-3">
                {!r.isApproved && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => setApproved(r.id, true), "Approved")}
                    className="rounded-full bg-espresso px-4 py-1.5 text-sm font-medium text-ivory hover:bg-coffee disabled:opacity-50"
                  >
                    Approve
                  </button>
                )}
                {r.isApproved && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => setHidden(r.id, !r.isHidden), r.isHidden ? "Unhidden" : "Hidden")}
                    className="rounded-full border border-coffee/20 px-4 py-1.5 text-sm text-espresso/70 hover:bg-cream disabled:opacity-50"
                  >
                    {r.isHidden ? "Unhide" : "Hide"}
                  </button>
                )}
                <ConfirmButton
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm text-espresso/50 hover:bg-red-50 hover:text-red-600"
                  title="Delete this review?"
                  confirmLabel="Delete"
                  onConfirm={() => run(() => deleteReview(r.id), "Deleted")}
                >
                  <Trash2 size={14} /> Delete
                </ConfirmButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
