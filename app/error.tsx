"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to logs/monitoring. `digest` correlates with the server log entry.
    console.error("Route error:", error);
  }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center px-6 py-20">
      <div className="max-w-md text-center">
        <p className="font-serif text-sm uppercase tracking-widestplus text-coffee/70">
          Something spilled
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tightest text-espresso">
          We hit an unexpected error
        </h1>
        <p className="mt-3 text-espresso/70">
          Sorry about that — this page failed to load. Try again, and if it keeps happening, please
          let us know.
        </p>
        {error.digest && (
          <p className="mt-2 text-xs text-espresso/40">Reference: {error.digest}</p>
        )}
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center justify-center rounded-full bg-espresso px-6 text-sm font-medium text-ivory transition-colors hover:bg-coffee"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full border border-coffee/20 px-6 text-sm font-medium text-espresso transition-colors hover:bg-cream"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
