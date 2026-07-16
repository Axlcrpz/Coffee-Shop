"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { createCustomerSession, destroyCustomerSession } from "@/lib/customer-auth";
import { checkRateLimit, clearRateLimit, minutesFrom, recordFailure } from "@/lib/rate-limit";

export type AuthResult = { ok: false; error: string };

// Only allow same-site relative redirects (defends against open-redirect).
function safeNext(next?: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export async function registerCustomer(input: {
  name: string;
  email: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = input.password ?? "";

  if (!name || !email || !password) return { ok: false, error: "All fields are required." };
  if (password.length < 8) return { ok: false, error: "Password must be at least 8 characters." };

  const existing = await prisma.customer.findUnique({ where: { email } });
  if (existing) return { ok: false, error: "An account with that email already exists." };

  const passwordHash = await hashPassword(password);
  const customer = await prisma.customer.create({ data: { name, email, passwordHash } });
  await createCustomerSession(customer.id);
  redirect(safeNext(input.next));
}

export async function loginCustomer(input: {
  email: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const email = input.email?.trim().toLowerCase();
  const password = input.password ?? "";
  const invalid: AuthResult = { ok: false, error: "Invalid email or password." };
  if (!email || !password) return { ok: false, error: "Enter your email and password." };

  const key = `customer-login:${email}`;
  const limit = await checkRateLimit(key);
  if (!limit.allowed) {
    return {
      ok: false,
      error: `Too many attempts. Try again in about ${minutesFrom(limit.retryAfterSec)} minute(s).`,
    };
  }

  const customer = await prisma.customer.findUnique({ where: { email } });
  if (!customer) {
    await recordFailure(key);
    return invalid;
  }
  const valid = await verifyPassword(password, customer.passwordHash);
  if (!valid) {
    await recordFailure(key);
    return invalid;
  }

  await clearRateLimit(key);
  await createCustomerSession(customer.id);
  redirect(safeNext(input.next));
}

export async function logoutCustomer(): Promise<void> {
  await destroyCustomerSession();
  redirect("/account/login");
}
