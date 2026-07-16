"use client";

import { useState } from "react";
import { createFirstOwner } from "./actions";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function SetupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    const res = await createFirstOwner({ name, email, password });
    // On success the action redirects to /admin; only failures return here.
    if (res && !res.ok) {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="name" className="mb-2 block text-sm font-medium text-espresso">
          Your name
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          placeholder="Cafe Owner"
          autoComplete="name"
          required
        />
      </div>
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-espresso">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="you@yourcafe.com"
          autoComplete="email"
          required
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium text-espresso">
          Password
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          placeholder="At least 10 characters"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </div>
      <div>
        <label htmlFor="confirm" className="mb-2 block text-sm font-medium text-espresso">
          Confirm password
        </label>
        <input
          id="confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={inputClass}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          minLength={10}
          required
        />
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="h-12 w-full rounded-full bg-espresso text-ivory shadow-soft transition-all duration-300 hover:bg-coffee hover:shadow-lift disabled:opacity-60"
      >
        {submitting ? "Creating account…" : "Create Owner account"}
      </button>
    </form>
  );
}
