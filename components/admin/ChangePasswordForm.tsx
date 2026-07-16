"use client";

import { useState } from "react";
import { useToast } from "./Toast";
import { changePassword } from "@/app/admin/account/actions";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function ChangePasswordForm() {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 8) {
      toast("error", "New password must be at least 8 characters.");
      return;
    }
    if (next !== confirm) {
      toast("error", "New passwords don't match.");
      return;
    }
    setSubmitting(true);
    const res = await changePassword({ currentPassword: current, newPassword: next });
    if (res.ok) {
      toast("success", "Password updated.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } else {
      toast("error", res.error);
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-coffee/10 bg-cream/40 p-6">
      <h2 className="font-serif text-lg font-semibold text-espresso">Change password</h2>

      <div>
        <label htmlFor="current" className="mb-1.5 block text-sm font-medium text-espresso">
          Current password
        </label>
        <input
          id="current"
          type="password"
          autoComplete="current-password"
          className={inputClass}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </div>

      <div>
        <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-espresso">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          className={inputClass}
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
        <p className="mt-1 text-xs text-espresso/40">At least 8 characters.</p>
      </div>

      <div>
        <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-espresso">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          className={inputClass}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory shadow-soft transition-colors hover:bg-coffee disabled:opacity-60"
      >
        {submitting ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
