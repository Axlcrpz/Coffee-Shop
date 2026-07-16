import type { InventoryItem } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type InventoryView = {
  id: string;
  name: string;
  unit: string;
  stock: number;
  lowStockThreshold: number;
  supplier: string | null;
  notes: string | null;
  isArchived: boolean;
  isLow: boolean;
};

function toView(i: InventoryItem): InventoryView {
  return {
    id: i.id,
    name: i.name,
    unit: i.unit,
    stock: i.stock,
    lowStockThreshold: i.lowStockThreshold,
    supplier: i.supplier,
    notes: i.notes,
    isArchived: i.isArchived,
    isLow: i.lowStockThreshold > 0 && i.stock <= i.lowStockThreshold,
  };
}

export async function getInventory(): Promise<InventoryView[]> {
  const rows = await prisma.inventoryItem.findMany({
    orderBy: [{ isArchived: "asc" }, { name: "asc" }],
  });
  return rows.map(toView);
}

export async function getLowStockCount(): Promise<number> {
  try {
    const items = await prisma.inventoryItem.findMany({
      where: { isArchived: false },
      select: { stock: true, lowStockThreshold: true },
    });
    return items.filter((i) => i.lowStockThreshold > 0 && i.stock <= i.lowStockThreshold).length;
  } catch {
    return 0;
  }
}
