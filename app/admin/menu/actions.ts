"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, roleAtLeast } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { OptionGroupInput } from "@/lib/menu-admin";

export type ProductInput = {
  id?: string;
  name: string;
  blurb: string;
  price: number;
  categoryId: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isSeasonal: boolean;
  isLimitedEdition: boolean;
  prepTimeMinutes: number | null;
  tags: string[];
  sortOrder: number;
  imageId: string | null;
  optionGroups: OptionGroupInput[];
};

type Result = { ok: true; id?: string } | { ok: false; error: string };

async function requireManager() {
  const user = await getCurrentUser();
  if (!user || !roleAtLeast(user.role, "MANAGER")) return null;
  return user;
}

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "item"
  );
}

// Menu changes are reflected on every public surface.
function revalidatePublic() {
  revalidatePath("/admin/menu");
  revalidatePath("/");
  revalidatePath("/order");
}

function validate(input: ProductInput): string | null {
  if (!input.name.trim()) return "Name is required.";
  if (!input.categoryId) return "Please choose a category.";
  if (!Number.isFinite(input.price) || input.price < 0) return "Enter a valid price.";

  for (const g of input.optionGroups) {
    if (!g.name.trim()) return "Every option group needs a name.";
    if (g.maxSelect < 1) return `"${g.name}" must allow at least one selection.`;
    if (g.minSelect < 0 || g.minSelect > g.maxSelect) {
      return `"${g.name}" has an invalid min/max.`;
    }
    if (g.options.length === 0) return `"${g.name}" needs at least one option.`;
    for (const o of g.options) {
      if (!o.name.trim()) return `An option in "${g.name}" is missing a name.`;
      if (!Number.isFinite(o.price) || o.price < 0) {
        return `"${o.name}" in "${g.name}" has an invalid price.`;
      }
    }
  }
  return null;
}

// Nested-create payload for a product's option groups + options, preserving
// the editor's ordering.
function groupsCreate(groups: OptionGroupInput[]) {
  return groups.map((g, gi) => ({
    name: g.name.trim(),
    pricingMode: g.pricingMode,
    required: g.required,
    minSelect: g.minSelect,
    maxSelect: g.maxSelect,
    sortOrder: gi,
    options: {
      create: g.options.map((o, oi) => ({
        name: o.name.trim(),
        price: o.price,
        isDefault: o.isDefault,
        isAvailable: o.isAvailable,
        stock: o.stock,
        sortOrder: oi,
      })),
    },
  }));
}

function writableFields(input: ProductInput) {
  return {
    name: input.name.trim(),
    blurb: input.blurb.trim(),
    basePrice: input.price,
    categoryId: input.categoryId,
    isAvailable: input.isAvailable,
    isFeatured: input.isFeatured,
    isBestSeller: input.isBestSeller,
    isSeasonal: input.isSeasonal,
    isLimitedEdition: input.isLimitedEdition,
    prepTimeMinutes: input.prepTimeMinutes,
    tags: input.tags,
    sortOrder: input.sortOrder,
    imageId: input.imageId,
  };
}

export async function createProduct(input: ProductInput): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const error = validate(input);
  if (error) return { ok: false, error };

  // Ensure a unique slug.
  const base = slugify(input.name);
  let slug = base;
  let n = 1;
  while (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${base}-${++n}`;
  }

  const product = await prisma.product.create({
    data: {
      ...writableFields(input),
      slug,
      // Owner-defined option groups only — no auto-generated sizes/prices.
      optionGroups: { create: groupsCreate(input.optionGroups) },
    },
  });
  await logAudit(user, "CREATE", "Product", product.id, `Created product "${product.name}"`);
  revalidatePublic();
  return { ok: true, id: product.id };
}

export async function updateProduct(input: ProductInput): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  if (!input.id) return { ok: false, error: "Missing product id." };
  const error = validate(input);
  if (error) return { ok: false, error };

  const productId = input.id;
  // Replace option groups atomically: clear the old set, then recreate from the
  // editor. (onDelete: Cascade removes the old options.)
  const product = await prisma.$transaction(async (tx) => {
    await tx.optionGroup.deleteMany({ where: { productId } });
    return tx.product.update({
      where: { id: productId },
      data: {
        ...writableFields(input),
        optionGroups: { create: groupsCreate(input.optionGroups) },
      },
    });
  });
  await logAudit(user, "UPDATE", "Product", product.id, `Updated product "${product.name}"`);
  revalidatePublic();
  return { ok: true, id: product.id };
}

export async function deleteProduct(id: string): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  // OrderItem.productId is SET NULL on delete, so order history is preserved.
  const product = await prisma.product.findUnique({ where: { id } });
  await prisma.product.delete({ where: { id } });
  await logAudit(user, "DELETE", "Product", id, `Deleted product "${product?.name ?? id}"`);
  revalidatePublic();
  return { ok: true };
}

export async function setArchived(id: string, archived: boolean): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const product = await prisma.product.update({
    where: { id },
    data: { isArchived: archived },
  });
  await logAudit(
    user,
    archived ? "ARCHIVE" : "RESTORE",
    "Product",
    id,
    `${archived ? "Archived" : "Restored"} "${product.name}"`,
  );
  revalidatePublic();
  return { ok: true };
}

export async function setAvailability(id: string, available: boolean): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };
  const product = await prisma.product.update({
    where: { id },
    data: { isAvailable: available },
  });
  await logAudit(
    user,
    "UPDATE",
    "Product",
    id,
    `Marked "${product.name}" ${available ? "available" : "unavailable"}`,
  );
  revalidatePublic();
  return { ok: true };
}

export async function moveProduct(id: string, direction: "up" | "down"): Promise<Result> {
  const user = await requireManager();
  if (!user) return { ok: false, error: "Not authorized." };

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return { ok: false, error: "Not found." };

  // Swap display order with the adjacent item in the same category.
  const neighbor = await prisma.product.findFirst({
    where: {
      categoryId: product.categoryId,
      isArchived: false,
      sortOrder: direction === "up" ? { lt: product.sortOrder } : { gt: product.sortOrder },
    },
    orderBy: { sortOrder: direction === "up" ? "desc" : "asc" },
  });
  if (!neighbor) return { ok: true }; // already at the edge

  await prisma.$transaction([
    prisma.product.update({ where: { id: product.id }, data: { sortOrder: neighbor.sortOrder } }),
    prisma.product.update({ where: { id: neighbor.id }, data: { sortOrder: product.sortOrder } }),
  ]);
  revalidatePublic();
  return { ok: true };
}
