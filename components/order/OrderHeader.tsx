"use client";

import Link from "next/link";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { useCart } from "./CartProvider";
import { CartDrawer } from "./CartDrawer";

export function OrderHeader() {
  const { count, openCart } = useCart();

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-coffee/10 bg-ivory/80 backdrop-blur-xl">
        <div className="container flex h-20 items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-espresso/70 transition-colors hover:text-espresso"
          >
            <ArrowLeft size={16} />
            <span className="font-serif text-lg font-semibold tracking-tightest text-espresso">
              BREW<span className="text-coffee">from</span>HOME
            </span>
          </Link>

          <button
            type="button"
            onClick={openCart}
            aria-label="Open cart"
            className="relative grid h-11 w-11 place-items-center rounded-full border border-coffee/20 text-espresso transition-colors hover:bg-cream"
          >
            <ShoppingBag size={18} />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-espresso px-1 text-[11px] font-medium text-ivory">
                {count}
              </span>
            )}
          </button>
        </div>
      </header>

      <CartDrawer />
    </>
  );
}
