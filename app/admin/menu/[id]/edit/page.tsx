import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getAdminProduct, getCategories } from "@/lib/menu-admin";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await requireStaff("MANAGER");
  const [product, categories] = await Promise.all([
    getAdminProduct(params.id),
    getCategories(),
  ]);
  if (!product) notFound();
  return <ProductForm categories={categories} initial={product} />;
}
