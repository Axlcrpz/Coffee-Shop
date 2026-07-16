import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getInventory } from "@/lib/inventory";
import { InventoryManager } from "@/components/admin/InventoryManager";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Inventory" };

export default async function AdminInventoryPage() {
  await requireStaff("MANAGER");
  const items = await getInventory();
  return <InventoryManager initial={items} />;
}
