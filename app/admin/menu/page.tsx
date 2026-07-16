import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getAdminProducts, getCategories } from "@/lib/menu-admin";
import { MenuTable } from "@/components/admin/MenuTable";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Menu management" };

export default async function AdminMenuPage() {
  await requireStaff("MANAGER");
  const [products, categories] = await Promise.all([getAdminProducts(), getCategories()]);
  return <MenuTable products={products} categories={categories} />;
}
