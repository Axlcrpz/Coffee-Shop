"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export type ItemInput = {
  id?: string;
  name: string;
  unit: string;
  lowStockThreshold: number;
  supplier: string | null;
  notes: string | null;
  stock?: number;
};

type Result = { ok: true } | { ok: false; error: string };

async function requireManager() {
  const user = await getCurrentUser();
  return user && roleAtLeast(user.role, "MANAGER") ? user : null;
}

export async function saveItem(input: ItemInput): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  if (!input.name.trim()) return { ok: false, error: "Name is required." };

  const data = {
    name: input.name.trim(),
    unit: input.unit.trim() || "pcs",
    lowStockThreshold: Math.max(0, input.lowStockThreshold || 0),
    supplier: input.supplier?.trim() || null,
    notes: input.notes?.trim() || null,
  };

  if (input.id) {
    const it = await prisma.inventoryItem.update({ where: { id: input.id }, data });
    await logAudit(user, "UPDATE", "InventoryItem", it.id, `Updated item "${it.name}"`);
  } else {
    const it = await prisma.inventoryItem.create({
      data: { ...data, stock: Number.isFinite(input.stock) ? Number(input.stock) : 0 },
    });
    await logAudit(user, "CREATE", "InventoryItem", it.id, `Created item "${it.name}"`);
  }
  revalidatePath("/admin/inventory");
  return { ok: true };
}

export async function adjustStock(id: string, delta: number, reason: string): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  if (!Number.isFinite(delta) || delta === 0) return { ok: false, error: "Enter a non-zero amount." };

  const it = await prisma.inventoryItem.update({
    where: { id },
    data: { stock: { increment: delta } },
  });
  await prisma.stockMovement.create({
    data: { itemId: id, delta, reason: reason?.trim() || null, userEmail: user.email },
  });
  await logAudit(
    user,
    "UPDATE",
    "InventoryItem",
    id,
    `Stock ${delta > 0 ? "+" : ""}${delta} ${it.unit} on "${it.name}"${reason ? ` (${reason})` : ""}`,
  );
  revalidatePath("/admin/inventory");
  return { ok: true };
}

export async function setArchived(id: string, archived: boolean): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const it = await prisma.inventoryItem.update({ where: { id }, data: { isArchived: archived } });
  await logAudit(
    user,
    archived ? "ARCHIVE" : "RESTORE",
    "InventoryItem",
    id,
    `${archived ? "Archived" : "Restored"} "${it.name}"`,
  );
  revalidatePath("/admin/inventory");
  return { ok: true };
}

export async function deleteItem(id: string): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const it = await prisma.inventoryItem.findUnique({ where: { id } });
  await prisma.inventoryItem.delete({ where: { id } });
  await logAudit(user, "DELETE", "InventoryItem", id, `Deleted item "${it?.name ?? id}"`);
  revalidatePath("/admin/inventory");
  return { ok: true };
}
