import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Record an admin action. Best-effort — never blocks the operation it logs. */
export async function logAudit(
  user: Pick<User, "id" | "email"> | null,
  action: "CREATE" | "UPDATE" | "DELETE" | "ARCHIVE" | "RESTORE",
  entityType: string,
  entityId: string | null,
  summary: string,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: user?.id ?? null,
        userEmail: user?.email ?? "system",
        action,
        entityType,
        entityId,
        summary,
      },
    });
  } catch (error) {
    console.error("[audit] failed to record:", error);
  }
}

export async function getAuditLogs(limit = 100) {
  return prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: limit });
}
