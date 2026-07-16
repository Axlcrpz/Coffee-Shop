// Brew Circle loyalty: 1 point per ₱10 spent; three tiers by lifetime points.

export const TIERS = [
  { name: "Bean", min: 0 },
  { name: "Roast", min: 100 },
  { name: "Reserve", min: 500 },
] as const;

export type TierInfo = {
  name: string;
  min: number;
  next: { name: string; min: number } | null;
  progress: number; // 0–100 toward next tier
  toNext: number; // points needed for next tier (0 if maxed)
};

export function tierFor(lifetimePoints: number): TierInfo {
  let current: { name: string; min: number } = TIERS[0];
  for (const t of TIERS) if (lifetimePoints >= t.min) current = t;
  const idx = TIERS.findIndex((t) => t.name === current.name);
  const next = idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
  const progress = next
    ? Math.min(100, Math.round(((lifetimePoints - current.min) / (next.min - current.min)) * 100))
    : 100;
  const toNext = next ? Math.max(0, next.min - lifetimePoints) : 0;
  return { name: current.name, min: current.min, next, progress, toNext };
}

export function pointsForOrder(total: number): number {
  return Math.max(0, Math.floor(total / 10));
}

// ── Redemption ───────────────────────────────────────────────────────────────
// Members redeem points for a discount: 1 point = ₱1, in steps of 50, capped at
// half the order subtotal so points can never fully zero out an order.
export const REDEEM_VALUE_PER_POINT = 1;
export const REDEEM_STEP = 50;
export const MAX_REDEEM_FRACTION = 0.5;

function floorToStep(n: number): number {
  return Math.max(0, Math.floor(n / REDEEM_STEP) * REDEEM_STEP);
}

/** The most points usable on this order, given the member's balance + subtotal. */
export function maxRedeemablePoints(balance: number, subtotal: number): number {
  const byBalance = floorToStep(balance);
  const byValue = floorToStep((subtotal * MAX_REDEEM_FRACTION) / REDEEM_VALUE_PER_POINT);
  return Math.min(byBalance, byValue);
}

/** Clamp a requested redemption to a valid, affordable, step-aligned amount. */
export function clampRedeem(requested: number, balance: number, subtotal: number): number {
  if (!Number.isFinite(requested) || requested <= 0) return 0;
  return Math.min(floorToStep(requested), maxRedeemablePoints(balance, subtotal));
}

export function discountForPoints(points: number): number {
  return Math.max(0, points) * REDEEM_VALUE_PER_POINT;
}
