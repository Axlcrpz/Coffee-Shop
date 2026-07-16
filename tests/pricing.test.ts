import { describe, expect, it } from "vitest";
import { priceLine, type PricingProduct } from "@/lib/pricing";

const size = {
  id: "g-size",
  name: "Size",
  pricingMode: "ABSOLUTE" as const,
  required: true,
  minSelect: 0,
  maxSelect: 1,
  options: [
    { id: "s", name: "Small", price: 120, isAvailable: true, stock: null },
    { id: "m", name: "Medium", price: 140, isAvailable: true, stock: null },
    { id: "l", name: "Large", price: 160, isAvailable: true, stock: null },
  ],
};
const addOns = {
  id: "g-add",
  name: "Add-ons",
  pricingMode: "ADD" as const,
  required: false,
  minSelect: 0,
  maxSelect: 3,
  options: [
    { id: "oat", name: "Oat milk", price: 25, isAvailable: true, stock: null },
    { id: "shot", name: "Extra shot", price: 30, isAvailable: true, stock: 2 },
    { id: "gone", name: "Sold out", price: 10, isAvailable: true, stock: 0 },
  ],
};

const latte: PricingProduct = { name: "Latte", basePrice: 120, optionGroups: [size, addOns] };
const fixed: PricingProduct = { name: "Cheesecake", basePrice: 150, optionGroups: [] };

describe("priceLine", () => {
  it("ABSOLUTE sets the base, ADD adds on top", () => {
    const r = priceLine(latte, ["l", "oat"]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.line.unitPrice).toBe(185);
      expect(r.line.variantName).toBe("Large");
      expect(r.line.descriptor).toBe("Latte — Large, Oat milk");
    }
  });

  it("a fixed-price product with no options uses basePrice", () => {
    const r = priceLine(fixed, []);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.line.unitPrice).toBe(150);
  });

  it("enforces a required group", () => {
    const r = priceLine(latte, []); // no size
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Please choose Size/);
  });

  it("rejects an unknown option id", () => {
    expect(priceLine(latte, ["does-not-exist"]).ok).toBe(false);
  });

  it("rejects a sold-out option", () => {
    const r = priceLine(latte, ["m", "gone"]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/sold out/i);
  });

  it("enforces maxSelect (single-select size)", () => {
    const r = priceLine(latte, ["s", "m"]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Too many choices for Size/);
  });

  it("surfaces stock-tracked selections for inventory decrement", () => {
    const r = priceLine(latte, ["m", "shot"]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      const shot = r.line.selected.find((o) => o.id === "shot");
      expect(shot?.stock).toBe(2);
      const oat = r.line.selected.find((o) => o.id === "oat");
      expect(oat).toBeUndefined();
    }
  });
});
