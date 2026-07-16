"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";

export type SetupResult = { ok: false; error: string };

const MIN_PASSWORD = 10;

/**
 * Creates the very first staff account (an Owner) on a fresh install.
 * Refuses once any user exists, so this endpoint can never be used to mint
 * extra admins after setup. There are deliberately no default credentials.
 */
export async function createFirstOwner(input: {
  name: string;
  email: string;
  password: string;
}): Promise<SetupResult> {
  const existing = await prisma.user.count();
  if (existing > 0) {
    return { ok: false, error: "Setup is already complete. Please sign in instead." };
  }

  const name = input.name?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = input.password ?? "";

  if (!name || !email || !password) return { ok: false, error: "All fields are required." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (password.length < MIN_PASSWORD) {
    return { ok: false, error: `Password must be at least ${MIN_PASSWORD} characters.` };
  }

  const passwordHash = await hashPassword(password);

  let userId: string;
  try {
    const user = await prisma.user.create({
      data: { name, email, role: "OWNER", passwordHash, isActive: true },
    });
    userId = user.id;
  } catch {
    // Unique email constraint is the backstop against a racing double-submit.
    return { ok: false, error: "Could not create the account. The email may already be in use." };
  }

  await createSession(userId);
  redirect("/admin");
}
