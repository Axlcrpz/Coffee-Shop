"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

type Result = { ok: true } | { ok: false; error: string };

/**
 * Change the signed-in user's own password. Requires the current password
 * (so a stolen session can't silently change it), enforces a minimum length,
 * and stores a fresh bcrypt hash. The current session stays valid.
 */
export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<Result> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "You're not signed in." };

  if (!input.currentPassword || !input.newPassword) {
    return { ok: false, error: "Please fill in both fields." };
  }
  if (input.newPassword.length < 8) {
    return { ok: false, error: "New password must be at least 8 characters." };
  }

  const valid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!valid) return { ok: false, error: "Your current password is incorrect." };
  if (input.newPassword === input.currentPassword) {
    return { ok: false, error: "New password must be different from the current one." };
  }

  const passwordHash = await hashPassword(input.newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await logAudit(user, "UPDATE", "User", user.id, "Changed own password");
  return { ok: true };
}
