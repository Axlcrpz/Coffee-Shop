import { describe, expect, it } from "vitest";
import {
  REDEEM_STEP,
  clampRedeem,
  discountForPoints,
  maxRedeemablePoints,
  pointsForOrder,
  tierFor,
} from "@/lib/loyalty";

describe("loyalty earning", () => {
  it("earns 1 point per ₱10, floored", () => {
    expect(pointsForOrder(0)).toBe(0);
    expect(pointsForOrder(9)).toBe(0);
    expect(pointsForOrder(10)).toBe(1);
    expect(pointsForOrder(199)).toBe(19);
  });
  it("never returns negative", () => {
    expect(pointsForOrder(-50)).toBe(0);
  });
});

describe("loyalty tiers", () => {
  it("maps lifetime points to the right tier", () => {
    expect(tierFor(0).name).toBe("Bean");
    expect(tierFor(99).name).toBe("Bean");
    expect(tierFor(100).name).toBe("Roast");
    expect(tierFor(500).name).toBe("Reserve");
    expect(tierFor(9999).name).toBe("Reserve");
  });
  it("reports progress and caps at the top tier", () => {
    expect(tierFor(50).progress).toBe(50); // halfway Bean → Roast
    expect(tierFor(600).next).toBeNull();
    expect(tierFor(600).progress).toBe(100);
  });
});

describe("loyalty redemption", () => {
  it("redeems in steps of 50, capped at 50% of subtotal", () => {
    expect(maxRedeemablePoints(500, 300)).toBe(150); // subtotal-capped
    expect(maxRedeemablePoints(80, 1000)).toBe(50); // balance-capped, floored to step
    expect(maxRedeemablePoints(40, 1000)).toBe(0); // below one full step
  });
  it("clamps a request to an affordable, step-aligned amount", () => {
    expect(clampRedeem(1000, 500, 300)).toBe(150);
    expect(clampRedeem(120, 500, 1000)).toBe(100);
    expect(clampRedeem(-5, 500, 1000)).toBe(0);
  });
  it("values each point at ₱1", () => {
    expect(discountForPoints(150)).toBe(150);
    expect(REDEEM_STEP).toBe(50);
  });
});
