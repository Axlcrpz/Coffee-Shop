import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export type Policy = { max: number; windowMs: number; lockMs: number };

// 8 failures in 15 minutes → locked for 15 minutes.
export const LOGIN_POLICY: Policy = {
  max: 8,
  windowMs: 15 * 60 * 1000,
  lockMs: 15 * 60 * 1000,
};

export type RateLimitState = { allowed: boolean; retryAfterSec: number };

/** Best-effort client IP from common proxy headers (for an extra key dimension). */
export function clientIp(): string {
  const h = headers();
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

/** Is this key currently locked? (Does not increment.) */
export async function checkRateLimit(key: string): Promise<RateLimitState> {
  const now = new Date();
  try {
    const rec = await prisma.rateLimit.findUnique({ where: { key } });
    if (rec?.lockedUntil && rec.lockedUntil > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((rec.lockedUntil.getTime() - now.getTime()) / 1000),
      };
    }
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    // Fail open on limiter errors — never block a legit login because the
    // limiter table is unavailable.
    return { allowed: true, retryAfterSec: 0 };
  }
}

/** Record a failed attempt; lock the key if the threshold is reached. */
export async function recordFailure(key: string, policy: Policy = LOGIN_POLICY): Promise<void> {
  const now = new Date();
  try {
    const rec = await prisma.rateLimit.findUnique({ where: { key } });
    let count = 1;
    let windowStart = now;
    if (rec && now.getTime() - rec.windowStart.getTime() < policy.windowMs) {
      count = rec.count + 1;
      windowStart = rec.windowStart;
    }
    const lockedUntil = count >= policy.max ? new Date(now.getTime() + policy.lockMs) : null;
    await prisma.rateLimit.upsert({
      where: { key },
      update: { count, windowStart, lockedUntil },
      create: { key, count, windowStart, lockedUntil },
    });
  } catch {
    /* limiter unavailable — ignore */
  }
}

/** Clear a key after a successful authentication. */
export async function clearRateLimit(key: string): Promise<void> {
  try {
    await prisma.rateLimit.deleteMany({ where: { key } });
  } catch {
    /* ignore */
  }
}

export function minutesFrom(sec: number): number {
  return Math.max(1, Math.ceil(sec / 60));
}
