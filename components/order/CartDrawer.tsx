"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useCart } from "./CartProvider";

export function CartDrawer() {
  const { items, isOpen, closeCart, setQuantity, removeItem, subtotal, clear } = useCart();

  return (
    <>
      <div
        aria-hidden
        onClick={closeCart}
        className={cn(
          "fixed inset-0 z-50 bg-espresso/40 backdrop-blur-sm transition-opacity duration-300",
          isOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        role="dialog"
        aria-label="Your order"
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-ivory shadow-lift transition-transform duration-300 ease-out",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <header className="flex items-center justify-between border-b border-coffee/10 px-6 py-5">
          <h2 className="font-serif text-xl font-semibold text-espresso">Your order</h2>
          <button
            type="button"
            aria-label="Close cart"
            onClick={closeCart}
            className="grid h-9 w-9 place-items-center rounded-full text-espresso/70 hover:bg-cream"
          >
            <X size={20} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingBag size={36} className="text-coffee/40" strokeWidth={1.5} />
            <p className="text-espresso/60">Your cart is empty.</p>
            <button
              type="button"
              onClick={closeCart}
              className="text-sm text-coffee underline-offset-4 hover:underline"
            >
              Browse the menu
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {items.map((item) => (
                <div key={item.key} className="flex gap-3 rounded-2xl border border-coffee/10 p-4">
                  <div className="flex-1">
                    <p className="font-medium text-espresso">{item.productName}</p>
                    {item.options.length > 0 && (
                      <p className="mt-0.5 text-xs text-espresso/50">
                        {item.options.map((o) => o.name).join(", ")}
                      </p>
                    )}
                    {item.note && (
                      <p className="mt-0.5 text-xs italic text-espresso/50">“{item.note}”</p>
                    )}
                    <p className="mt-1 text-sm text-espresso/70">
                      {brand.currency}
                      {item.unitPrice} each
                    </p>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex items-center gap-2 rounded-full border border-coffee/20 px-1.5 py-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          className="grid h-6 w-6 place-items-center rounded-full text-espresso/70 hover:bg-cream"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-4 text-center text-sm tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          className="grid h-6 w-6 place-items-center rounded-full text-espresso/70 hover:bg-cream"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => removeItem(item.key)}
                        className="text-espresso/40 hover:text-espresso"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="font-serif text-espresso">
                    {brand.currency}
                    {item.unitPrice * item.quantity}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={clear}
                className="text-xs text-espresso/40 underline-offset-4 hover:text-espresso hover:underline"
              >
                Clear cart
              </button>
            </div>

            <footer className="border-t border-coffee/10 px-6 py-5">
              <div className="flex items-center justify-between">
                <span className="text-espresso/70">Subtotal</span>
                <span className="font-serif text-xl text-espresso">
                  {brand.currency}
                  {subtotal}
                </span>
              </div>
              <Link
                href="/order/checkout"
                onClick={closeCart}
                className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-espresso text-ivory shadow-soft transition-all duration-300 hover:bg-coffee hover:shadow-lift"
              >
                Proceed to checkout
              </Link>
            </footer>
          </>
        )}
      </aside>
    </>
  );
}
