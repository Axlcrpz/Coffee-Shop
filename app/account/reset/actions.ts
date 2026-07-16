"use server";

import { createHash } from "crypto";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export type ResetResult = { ok: false; error: string };

export async function resetPassword(input: {
  token: string;
  password: string;
}): Promise<ResetResult> {
  const token = input.token?.trim();
  const password = input.password ?? "";
  if (!token) return { ok: false, error: "This reset link is invalid." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  const invalid: ResetResult = { ok: false, error: "This reset link is invalid or has expired." };
  if (!record || record.usedAt || record.expiresAt < new Date()) return invalid;

  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.customer.update({ where: { id: record.customerId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    // Revoke existing sessions so any stolen session can't outlive the reset.
    prisma.customerSession.deleteMany({ where: { customerId: record.customerId } }),
  ]);

  redirect("/account/login?reset=1");
}
