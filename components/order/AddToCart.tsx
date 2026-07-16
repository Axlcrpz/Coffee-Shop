"use client";

import { useMemo, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { OrderableOptionGroup, OrderableProduct } from "@/lib/products";
import { brand } from "@/lib/brand";
import { cartItemKey, type CartOption } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { useCart } from "./CartProvider";

type OptionOf = OrderableOptionGroup["options"][number];

function initialSelection(groups: OrderableOptionGroup[]): Record<string, string[]> {
  const sel: Record<string, string[]> = {};
  for (const g of groups) {
    // Pre-select a single-select group's default (or first available) when it's
    // required or has an explicit default, so a price shows immediately.
    if (g.maxSelect === 1 && (g.required || g.options.some((o) => o.isDefault))) {
      const def =
        g.options.find((o) => o.isDefault && !o.soldOut) ?? g.options.find((o) => !o.soldOut);
      sel[g.id] = def ? [def.id] : [];
    } else {
      sel[g.id] = [];
    }
  }
  return sel;
}

export function AddToCart({ product }: { product: OrderableProduct }) {
  const { addItem } = useCart();
  const [sel, setSel] = useState<Record<string, string[]>>(() =>
    initialSelection(product.optionGroups),
  );
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  const lookup = useMemo(() => {
    const m = new Map<string, { group: OrderableOptionGroup; option: OptionOf }>();
    for (const g of product.optionGroups) for (const o of g.options) m.set(o.id, { group: g, option: o });
    return m;
  }, [product]);

  const selectedIds = Object.values(sel).flat();
  const selected = selectedIds.map((id) => lookup.get(id)).filter(Boolean) as {
    group: OrderableOptionGroup;
    option: OptionOf;
  }[];

  const absolute = selected.filter((s) => s.group.pricingMode === "ABSOLUTE");
  const base = absolute.length
    ? absolute.reduce((sum, s) => sum + s.option.price, 0)
    : product.basePrice;
  const addTotal = selected
    .filter((s) => s.group.pricingMode === "ADD")
    .reduce((sum, s) => sum + s.option.price, 0);
  const unitPrice = base + addTotal;

  const missingRequired = product.optionGroups.filter((g) => {
    const count = (sel[g.id] ?? []).length;
    const min = g.required ? Math.max(g.minSelect, 1) : g.minSelect;
    return count < min;
  });
  const canAdd = missingRequired.length === 0;

  const toggle = (g: OrderableOptionGroup, optionId: string) => {
    setSel((prev) => {
      const current = prev[g.id] ?? [];
      if (g.maxSelect === 1) {
        if (current[0] === optionId && !g.required) return { ...prev, [g.id]: [] };
        return { ...prev, [g.id]: [optionId] };
      }
      if (current.includes(optionId)) return { ...prev, [g.id]: current.filter((x) => x !== optionId) };
      if (current.length >= g.maxSelect) return prev; // at the limit
      return { ...prev, [g.id]: [...current, optionId] };
    });
  };

  const handleAdd = () => {
    if (!canAdd) return;
    const options: CartOption[] = selected.map((s) => ({
      groupId: s.group.id,
      groupName: s.group.name,
      name: s.option.name,
      price: s.option.price,
      pricingMode: s.group.pricingMode,
    }));
    addItem({
      key: cartItemKey(product.slug, selectedIds, note),
      productSlug: product.slug,
      productName: product.name,
      options,
      optionIds: selectedIds,
      note: note.trim() || undefined,
      unitPrice,
      quantity: qty,
    });
    setJustAdded(true);
    setQty(1);
    setNote("");
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <div className="mt-5 space-y-4">
      {product.optionGroups.map((g) => (
        <div key={g.id}>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-espresso/50">
            {g.name}
            {g.required && <span className="text-coffee"> *</span>}
            {g.maxSelect > 1 && (
              <span className="normal-case text-espresso/40"> · choose up to {g.maxSelect}</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {g.options.map((o) => {
              const active = (sel[g.id] ?? []).includes(o.id);
              const priceLabel =
                g.pricingMode === "ABSOLUTE"
                  ? `${brand.currency}${o.price}`
                  : o.price > 0
                    ? `+${brand.currency}${o.price}`
                    : "";
              return (
                <button
                  key={o.id}
                  type="button"
                  disabled={o.soldOut}
                  onClick={() => toggle(g, o.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors",
                    o.soldOut
                      ? "cursor-not-allowed border-coffee/10 text-espresso/30 line-through"
                      : active
                        ? "border-espresso bg-espresso text-ivory"
                        : "border-coffee/20 text-espresso/70 hover:border-coffee/50",
                  )}
                >
                  {active && <Check size={12} />}
                  {o.name}
                  {priceLabel && <span className="opacity-70">{priceLabel}</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add a note (optional) — e.g. less sugar, no onions"
        className="w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40"
      />

      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 rounded-full border border-coffee/20 px-2 py-1">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="grid h-7 w-7 place-items-center rounded-full text-espresso/70 hover:bg-cream"
          >
            <Minus size={14} />
          </button>
          <span className="w-5 text-center text-sm tabular-nums">{qty}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQty((q) => q + 1)}
            className="grid h-7 w-7 place-items-center rounded-full text-espresso/70 hover:bg-cream"
          >
            <Plus size={14} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!canAdd}
          className={cn(
            "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-ivory shadow-soft transition-all duration-300",
            !canAdd
              ? "cursor-not-allowed bg-espresso/40"
              : justAdded
                ? "bg-coffee"
                : "bg-espresso hover:bg-coffee hover:shadow-lift",
          )}
        >
          {justAdded ? (
            <>
              <Check size={16} /> Added
            </>
          ) : !canAdd ? (
            <>Choose {missingRequired[0].name}</>
          ) : (
            <>
              Add · {brand.currency}
              {unitPrice * qty}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
