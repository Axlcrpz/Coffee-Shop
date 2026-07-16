// Pure order-line pricing. No DB/framework imports, so it's unit-testable and
// is the single source of truth for how a line's price + descriptor are formed
// from a product and the customer's selected option ids.

export type PricingOption = {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  stock: number | null; // null = not stock-tracked
};

export type PricingGroup = {
  id: string;
  name: string;
  pricingMode: "ABSOLUTE" | "ADD";
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: PricingOption[];
};

export type PricingProduct = {
  name: string;
  basePrice: number;
  // In display order (sorted by sortOrder by the caller).
  optionGroups: PricingGroup[];
};

export type PricedLine = {
  unitPrice: number;
  /** Human-readable line label, e.g. "Spanish Latte — Large, Oat milk". */
  descriptor: string;
  /** ABSOLUTE option names joined, for the OrderItem.variantName snapshot. */
  variantName: string | null;
  /** The chosen options (used for stock decrements). */
  selected: PricingOption[];
};

export type PriceResult = { ok: true; line: PricedLine } | { ok: false; error: string };

/**
 * Validate a selection and compute its unit price.
 * - ABSOLUTE options set the base price; ADD options add to it.
 * - Enforces each group's required / min / max rules + availability.
 */
export function priceLine(product: PricingProduct, rawOptionIds: string[]): PriceResult {
  const index = new Map<string, { option: PricingOption; group: PricingGroup }>();
  for (const g of product.optionGroups) {
    for (const o of g.options) index.set(o.id, { option: o, group: g });
  }

  const selected: { option: PricingOption; group: PricingGroup }[] = [];
  for (const id of Array.from(new Set(rawOptionIds))) {
    const hit = index.get(id);
    if (!hit) return { ok: false, error: `A choice for "${product.name}" is no longer available.` };
    if (!hit.option.isAvailable || hit.option.stock === 0) {
      return { ok: false, error: `"${hit.option.name}" for ${product.name} is sold out.` };
    }
    selected.push(hit);
  }

  for (const g of product.optionGroups) {
    const count = selected.filter((s) => s.group.id === g.id).length;
    const min = g.required ? Math.max(g.minSelect, 1) : g.minSelect;
    if (count < min) return { ok: false, error: `Please choose ${g.name} for ${product.name}.` };
    if (count > g.maxSelect) {
      return { ok: false, error: `Too many choices for ${g.name} on ${product.name}.` };
    }
  }

  const absolute = selected.filter((s) => s.group.pricingMode === "ABSOLUTE");
  const base = absolute.length
    ? absolute.reduce((sum, s) => sum + s.option.price, 0)
    : product.basePrice;
  const addTotal = selected
    .filter((s) => s.group.pricingMode === "ADD")
    .reduce((sum, s) => sum + s.option.price, 0);
  const unitPrice = base + addTotal;

  const chosenNames = product.optionGroups.flatMap((g) =>
    selected.filter((s) => s.group.id === g.id).map((s) => s.option.name),
  );
  const descriptor = chosenNames.length ? `${product.name} — ${chosenNames.join(", ")}` : product.name;
  const variantName = absolute.map((s) => s.option.name).join(", ") || null;

  return {
    ok: true,
    line: { unitPrice, descriptor, variantName, selected: selected.map((s) => s.option) },
  };
}
