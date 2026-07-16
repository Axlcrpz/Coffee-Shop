"use client";

import { useState, useTransition, type ReactNode } from "react";

export function ConfirmButton({
  children,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  className,
}: {
  children: ReactNode;
  onConfirm: () => Promise<void> | void;
  title: string;
  message?: string;
  confirmLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-espresso/40 p-4 backdrop-blur-sm"
          onClick={() => !pending && setOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-ivory p-6 shadow-lift"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-lg font-semibold text-espresso">{title}</h3>
            {message && <p className="mt-2 text-sm text-espresso/70">{message}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                className="rounded-full px-4 py-2 text-sm text-espresso/70 hover:bg-cream disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(async () => { await onConfirm(); setOpen(false); })}
                className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {pending ? "Working…" : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
