"use server";

import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { sendPasswordReset } from "@/lib/email";
import { checkRateLimit, recordFailure } from "@/lib/rate-limit";

export type ForgotResult = { ok: true } | { ok: false; error: string };

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function requestPasswordReset(input: { email: string }): Promise<ForgotResult> {
  const email = input.email?.trim().toLowerCase();
  if (!email) return { ok: false, error: "Enter your email address." };

  // Throttle requests: limits email-bombing and blind enumeration probing.
  const key = `pwreset:${email}`;
  const limit = await checkRateLimit(key);
  if (!limit.allowed) return { ok: true }; // stay generic even when throttled
  await recordFailure(key);

  const customer = await prisma.customer.findUnique({ where: { email } });
  if (customer) {
    // One live token at a time: drop any prior unused ones first.
    await prisma.passwordResetToken.deleteMany({
      where: { customerId: customer.id, usedAt: null },
    });
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await prisma.passwordResetToken.create({
      data: { tokenHash, customerId: customer.id, expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
    });
    await sendPasswordReset({
      to: customer.email,
      name: customer.name,
      resetUrl: `${env.appUrl}/account/reset?token=${token}`,
    });
  }

  // Never reveal whether the email is registered.
  return { ok: true };
}
