"use client";

import { useState } from "react";
import { requestPasswordReset } from "./actions";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await requestPasswordReset({ email });
    setSubmitting(false);
    if (res.ok) setDone(true);
    else setError(res.error);
  };

  if (done) {
    return (
      <p className="rounded-xl bg-cream px-4 py-4 text-sm text-espresso/80">
        If an account exists for that email, we&apos;ve sent a link to reset your password. It
        expires in 1 hour.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input
        className={inputClass}
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
        required
      />
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="h-12 w-full rounded-full bg-espresso text-ivory shadow-soft transition-all hover:bg-coffee hover:shadow-lift disabled:opacity-60"
      >
        {submitting ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
