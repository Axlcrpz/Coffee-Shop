import type { Category, Option, OptionGroup, Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Shared shapes for the admin option editor (client) + save actions (server).
export type OptionInput = {
  name: string;
  price: number;
  isDefault: boolean;
  isAvailable: boolean;
  stock: number | null;
};

export type OptionGroupInput = {
  name: string;
  pricingMode: "ABSOLUTE" | "ADD";
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: OptionInput[];
};

export type AdminProduct = {
  id: string;
  slug: string;
  name: string;
  blurb: string;
  price: number;
  categoryId: string;
  categoryName: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isSeasonal: boolean;
  isLimitedEdition: boolean;
  isArchived: boolean;
  sortOrder: number;
  prepTimeMinutes: number | null;
  tags: string[];
  imageId: string | null;
  optionGroups: OptionGroupInput[];
};

type ProductWithRelations = Product & {
  category: Category;
  optionGroups?: (OptionGroup & { options: Option[] })[];
};

function toAdminProduct(p: ProductWithRelations): AdminProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    blurb: p.blurb,
    price: Number(p.basePrice),
    categoryId: p.categoryId,
    categoryName: p.category.name,
    isAvailable: p.isAvailable,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isSeasonal: p.isSeasonal,
    isLimitedEdition: p.isLimitedEdition,
    isArchived: p.isArchived,
    sortOrder: p.sortOrder,
    prepTimeMinutes: p.prepTimeMinutes,
    tags: Array.isArray(p.tags) ? (p.tags as string[]) : [],
    imageId: p.imageId,
    optionGroups: (p.optionGroups ?? [])
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((g) => ({
        name: g.name,
        pricingMode: g.pricingMode,
        required: g.required,
        minSelect: g.minSelect,
        maxSelect: g.maxSelect,
        options: g.options
          .slice()
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((o) => ({
            name: o.name,
            price: Number(o.price),
            isDefault: o.isDefault,
            isAvailable: o.isAvailable,
            stock: o.stock,
          })),
      })),
  };
}

export async function getAdminProducts(): Promise<AdminProduct[]> {
  const rows = await prisma.product.findMany({
    orderBy: [{ isArchived: "asc" }, { category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    include: { category: true },
  });
  return rows.map(toAdminProduct);
}

export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const p = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      optionGroups: { include: { options: true }, orderBy: { sortOrder: "asc" } },
    },
  });
  return p ? toAdminProduct(p) : null;
}

export async function getCategories() {
  return prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true },
  });
}
