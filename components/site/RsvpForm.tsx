"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { rsvpToEvent } from "@/app/events/actions";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function RsvpForm({ eventId }: { eventId: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [party, setParty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (done) {
    return (
      <div className="rounded-2xl border border-coffee/10 bg-cream p-6 text-center">
        <p className="text-espresso">You&apos;re on the list — see you there!</p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await rsvpToEvent({ eventId, name, email: email || undefined, partySize: party });
    if (res.ok) setDone(true);
    else {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-coffee/10 bg-cream p-6">
      <p className="font-serif text-lg font-semibold text-espresso">RSVP</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <input
          className={inputClass}
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className={inputClass}
          placeholder="Email (optional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm text-espresso/70">Guests</span>
        <div className="flex items-center gap-3 rounded-full border border-coffee/20 px-2 py-1">
          <button
            type="button"
            aria-label="Fewer guests"
            onClick={() => setParty((p) => Math.max(1, p - 1))}
            className="grid h-7 w-7 place-items-center rounded-full text-espresso/70 hover:bg-ivory"
          >
            <Minus size={14} />
          </button>
          <span className="w-5 text-center text-sm tabular-nums">{party}</span>
          <button
            type="button"
            aria-label="More guests"
            onClick={() => setParty((p) => Math.min(20, p + 1))}
            className="grid h-7 w-7 place-items-center rounded-full text-espresso/70 hover:bg-ivory"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className={cn(
          "mt-5 h-11 w-full rounded-full bg-espresso text-sm font-medium text-ivory transition-colors hover:bg-coffee disabled:opacity-60",
        )}
      >
        {submitting ? "Reserving your spot…" : "Reserve my spot"}
      </button>
    </form>
  );
}
