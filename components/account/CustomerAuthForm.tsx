"use client";

import { useState } from "react";
import Link from "next/link";
import { loginCustomer, registerCustomer } from "@/app/account/actions";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function CustomerAuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res =
      mode === "register"
        ? await registerCustomer({ name, email, password, next })
        : await loginCustomer({ email, password, next });
    // On success the action redirects; only failures return here.
    if (res && !res.ok) {
      setError(res.error);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {mode === "register" && (
        <input
          className={inputClass}
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
      )}
      <input
        className={inputClass}
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
      />
      <input
        className={inputClass}
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete={mode === "register" ? "new-password" : "current-password"}
      />

      {mode === "login" && (
        <div className="text-right">
          <Link
            href="/account/forgot"
            className="text-sm text-espresso/60 underline-offset-4 hover:text-espresso hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="h-12 w-full rounded-full bg-espresso text-ivory shadow-soft transition-all hover:bg-coffee hover:shadow-lift disabled:opacity-60"
      >
        {submitting
          ? mode === "register"
            ? "Creating…"
            : "Signing in…"
          : mode === "register"
            ? "Create account"
            : "Sign in"}
      </button>

      <p className="text-center text-sm text-espresso/60">
        {mode === "register" ? (
          <>
            Already have an account?{" "}
            <Link
              href={`/account/login${next ? `?next=${encodeURIComponent(next)}` : ""}`}
              className="text-coffee underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link
              href={`/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}
              className="text-coffee underline-offset-4 hover:underline"
            >
              Join the Brew Circle
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
