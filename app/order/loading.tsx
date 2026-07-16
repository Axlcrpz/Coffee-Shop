// Loading state for the public ordering flow. Safe here because these routes
// don't perform redirect guards — a Suspense boundary over a redirecting page
// would downgrade its 307 to a client-only redirect (see docs/production-hardening.md).
export default function OrderLoading() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-4">
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-coffee/30 border-t-coffee"
          aria-hidden
        />
        <p className="text-sm text-espresso/60">Brewing the menu…</p>
        <span className="sr-only">Loading</span>
      </div>
    </div>
  );
}
