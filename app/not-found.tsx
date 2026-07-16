import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-6 py-20">
      <div className="max-w-md text-center">
        <p className="font-serif text-6xl font-semibold tracking-tightest text-coffee">404</p>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-espresso">
          This page isn’t on the menu
        </h1>
        <p className="mt-3 text-espresso/70">
          The page you’re looking for doesn’t exist or may have moved.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full bg-espresso px-6 text-sm font-medium text-ivory transition-colors hover:bg-coffee"
          >
            Back home
          </Link>
          <Link
            href="/order"
            className="inline-flex h-11 items-center justify-center rounded-full border border-coffee/20 px-6 text-sm font-medium text-espresso transition-colors hover:bg-cream"
          >
            Order coffee
          </Link>
        </div>
      </div>
    </main>
  );
}
