import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { getCategories } from "@/lib/menu-admin";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New menu item" };

export default async function NewProductPage() {
  await requireStaff("MANAGER");
  const categories = await getCategories();
  return <ProductForm categories={categories} initial={null} />;
}
