"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, verifyPassword } from "@/lib/auth";
import { checkRateLimit, clearRateLimit, minutesFrom, recordFailure } from "@/lib/rate-limit";

export type LoginResult = { ok: false; error: string };

export async function login(input: {
  email: string;
  password: string;
}): Promise<LoginResult> {
  const email = input.email?.trim().toLowerCase();
  const password = input.password ?? "";
  if (!email || !password) {
    return { ok: false, error: "Enter your email and password." };
  }

  const key = `staff-login:${email}`;
  const limit = await checkRateLimit(key);
  if (!limit.allowed) {
    return {
      ok: false,
      error: `Too many attempts. Try again in about ${minutesFrom(limit.retryAfterSec)} minute(s).`,
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  // Generic message either way — don't reveal whether the email exists.
  const invalid: LoginResult = { ok: false, error: "Invalid email or password." };
  if (!user || !user.isActive) {
    await recordFailure(key);
    return invalid;
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await recordFailure(key);
    return invalid;
  }

  await clearRateLimit(key);
  await createSession(user.id);
  redirect("/admin/orders");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
