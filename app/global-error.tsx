"use client";

import { useEffect } from "react";

// Catches errors thrown in the root layout itself. It replaces the whole
// document, so it must render its own <html>/<body> and can't rely on the app's
// CSS — styles are inlined.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#F8F7F3",
          color: "#2A1E18",
          fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
        }}
      >
        <div style={{ maxWidth: 420, textAlign: "center", padding: "0 1.5rem" }}>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 .5rem" }}>Something went wrong</h1>
          <p style={{ opacity: 0.7, margin: "0 0 1.5rem" }}>
            The application failed to load. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              background: "#2A1E18",
              color: "#F8F7F3",
              border: 0,
              borderRadius: 999,
              padding: ".7rem 1.6rem",
              fontSize: ".95rem",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
