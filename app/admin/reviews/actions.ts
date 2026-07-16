"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

type Result = { ok: true } | { ok: false; error: string };

async function requireModerator() {
  const user = await getCurrentUser();
  return user && roleAtLeast(user.role, "MANAGER") ? user : null;
}

function revalidatePublic() {
  revalidatePath("/");
  revalidatePath("/admin/reviews");
}

export async function setApproved(id: string, approved: boolean): Promise<Result> {
  const user = await requireModerator();
  if (!user) return { ok: false, error: "Not authorized." };
  const r = await prisma.review.update({
    where: { id },
    data: { isApproved: approved, isHidden: false },
  });
  await logAudit(user, "UPDATE", "Review", id, `${approved ? "Approved" : "Unapproved"} review by ${r.authorName}`);
  revalidatePublic();
  return { ok: true };
}

export async function setHidden(id: string, hidden: boolean): Promise<Result> {
  const user = await requireModerator();
  if (!user) return { ok: false, error: "Not authorized." };
  const r = await prisma.review.update({ where: { id }, data: { isHidden: hidden } });
  await logAudit(user, "UPDATE", "Review", id, `${hidden ? "Hid" : "Unhid"} review by ${r.authorName}`);
  revalidatePublic();
  return { ok: true };
}

export async function deleteReview(id: string): Promise<Result> {
  const user = await requireModerator();
  if (!user) return { ok: false, error: "Not authorized." };
  const r = await prisma.review.findUnique({ where: { id } });
  await prisma.review.delete({ where: { id } });
  await logAudit(user, "DELETE", "Review", id, `Deleted review by ${r?.authorName ?? id}`);
  revalidatePublic();
  return { ok: true };
}
