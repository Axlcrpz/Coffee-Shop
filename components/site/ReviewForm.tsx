"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { submitReview } from "@/app/reviews/actions";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-cream/40 px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function ReviewForm() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reviews are members-only; check auth without making the page dynamic.
  useEffect(() => {
    let active = true;
    fetch("/api/account/loyalty")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) setAuthed(Boolean(d?.authenticated));
      })
      .catch(() => {
        if (active) setAuthed(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (done) {
    return (
      <div className="rounded-2xl border border-coffee/10 bg-ivory p-6 text-center">
        <p className="text-espresso">
          Thank you! Your review will appear here once it&apos;s approved.
        </p>
      </div>
    );
  }

  if (authed === null) return null; // brief loading

  if (!authed) {
    return (
      <div className="rounded-2xl border border-coffee/10 bg-ivory p-6 text-center">
        <p className="font-serif text-lg font-semibold text-espresso">Leave a review</p>
        <p className="mt-1 text-sm text-espresso/60">Sign in to share how your visit went.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link
            href="/account/login?next=/"
            className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-coffee"
          >
            Sign in
          </Link>
          <Link
            href="/account/register?next=/"
            className="rounded-full border border-coffee/20 px-6 py-2.5 text-sm text-espresso/70 transition-colors hover:bg-cream"
          >
            Join the Brew Circle
          </Link>
        </div>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) {
      setError("Please write a few words.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await submitReview({ rating, body });
    if (res.ok) setDone(true);
    else {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-coffee/10 bg-ivory p-6">
      <p className="font-serif text-lg font-semibold text-espresso">Leave a review</p>

      <div className="mt-3 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(n)}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
          >
            <Star
              size={24}
              className={cn(
                (hover || rating) >= n ? "fill-gold text-gold" : "fill-transparent text-coffee/25",
              )}
            />
          </button>
        ))}
      </div>

      <textarea
        className={cn(inputClass, "mt-4")}
        rows={3}
        placeholder="How was your visit?"
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="mt-4 rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-coffee disabled:opacity-60"
      >
        {submitting ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}
