"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { createReservation, type ReservationInput } from "@/app/reserve/actions";
import { cn } from "@/lib/utils";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

const MAX_PARTY = 12;

type Slot = { time: string; remaining: number };

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function format12h(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

export function ReservationForm({
  initialName = "",
  initialEmail = "",
}: {
  initialName?: string;
  initialEmail?: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(todayStr());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [time, setTime] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setTime("");
    fetch(`/api/reservations/availability?date=${date}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) setSlots(d.slots || []);
      })
      .catch(() => {
        if (active) setSlots([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [date]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter your name.");
    if (!time) return setError("Please choose a time.");
    setSubmitting(true);
    setError(null);
    const payload: ReservationInput = {
      customerName: name,
      customerPhone: phone || undefined,
      customerEmail: email || undefined,
      partySize,
      date,
      time,
      notes: notes || undefined,
    };
    const res = await createReservation(payload);
    if (res.ok) {
      router.push(`/reserve/${res.reference}`);
    } else {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="date" className="mb-2 block text-sm font-medium text-espresso">
            Date
          </label>
          <input
            id="date"
            type="date"
            min={todayStr()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <span className="mb-2 block text-sm font-medium text-espresso">Party size</span>
          <div className="inline-flex items-center gap-3 rounded-xl border border-coffee/20 px-3 py-2">
            <button
              type="button"
              aria-label="Fewer"
              onClick={() => setPartySize((p) => Math.max(1, p - 1))}
              className="grid h-8 w-8 place-items-center rounded-full text-espresso/70 hover:bg-cream"
            >
              <Minus size={15} />
            </button>
            <span className="w-6 text-center tabular-nums">{partySize}</span>
            <button
              type="button"
              aria-label="More"
              onClick={() => setPartySize((p) => Math.min(MAX_PARTY, p + 1))}
              className="grid h-8 w-8 place-items-center rounded-full text-espresso/70 hover:bg-cream"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      </div>

      <div>
        <span className="mb-2 block text-sm font-medium text-espresso">Time</span>
        {loadingSlots ? (
          <p className="text-sm text-espresso/50">Loading times…</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((s) => {
              const disabled = s.remaining < partySize;
              const selected = time === s.time;
              return (
                <button
                  key={s.time}
                  type="button"
                  disabled={disabled}
                  onClick={() => setTime(s.time)}
                  className={cn(
                    "flex flex-col rounded-xl border px-2 py-2 text-center transition-colors",
                    selected
                      ? "border-espresso bg-espresso text-ivory"
                      : "border-coffee/20 text-espresso/80 hover:border-coffee/50",
                    disabled && "cursor-not-allowed opacity-40 hover:border-coffee/20",
                  )}
                >
                  <span className="text-sm">{format12h(s.time)}</span>
                  <span className={cn("text-[11px]", selected ? "text-ivory/70" : "text-espresso/40")}>
                    {s.remaining === 0 ? "Full" : `${s.remaining} left`}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="rname" className="mb-2 block text-sm font-medium text-espresso">
          Name <span className="text-coffee">*</span>
        </label>
        <input id="rname" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="rphone" className="mb-2 block text-sm font-medium text-espresso">
            Phone <span className="text-espresso/40">(optional)</span>
          </label>
          <input id="rphone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="remail" className="mb-2 block text-sm font-medium text-espresso">
            Email <span className="text-espresso/40">(optional)</span>
          </label>
          <input id="remail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="rnotes" className="mb-2 block text-sm font-medium text-espresso">
          Notes <span className="text-espresso/40">(optional)</span>
        </label>
        <textarea
          id="rnotes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="High chair, window seat, celebrating something…"
          className={inputClass}
        />
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-14 w-full items-center justify-center rounded-full bg-espresso px-8 text-base font-medium text-ivory shadow-soft transition-all duration-300 hover:bg-coffee hover:shadow-lift disabled:opacity-60"
      >
        {submitting ? "Reserving…" : "Reserve table"}
      </button>
    </form>
  );
}
