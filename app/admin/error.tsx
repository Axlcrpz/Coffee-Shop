"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin error:", error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center p-10">
      <div className="max-w-md text-center">
        <h1 className="font-serif text-2xl font-semibold text-espresso">This panel hit an error</h1>
        <p className="mt-3 text-espresso/70">
          Something went wrong loading this section. Try again, and check the server logs if it
          persists.
        </p>
        {error.digest && <p className="mt-2 text-xs text-espresso/40">Reference: {error.digest}</p>}
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-espresso px-6 text-sm font-medium text-ivory transition-colors hover:bg-coffee"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
