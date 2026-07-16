import type { Badge, Category, Option, OptionGroup, Product } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { featuredMenu, type MenuItem } from "@/lib/menu";

const badgeLabel: Record<Badge, string> = {
  BEST_SELLER: "Best Seller",
  SIGNATURE: "Signature",
  SEASONAL: "Seasonal",
  NEW: "New",
};

type BadgeFlags = {
  isBestSeller: boolean;
  isLimitedEdition: boolean;
  isSeasonal: boolean;
  badge: Badge | null;
};

// The displayed badge is derived from the admin's flags (highest priority wins),
// falling back to the stored badge enum.
function deriveBadge(p: BadgeFlags): string | undefined {
  if (p.isBestSeller) return "Best Seller";
  if (p.isLimitedEdition) return "Limited Edition";
  if (p.isSeasonal) return "Seasonal";
  return p.badge ? badgeLabel[p.badge] : undefined;
}

function imageUrlOf(imageId: string | null): string | null {
  return imageId ? `/api/images/${imageId}` : null;
}

type ProductWithCategory = Product & { category: Category };

function toMenuItem(p: ProductWithCategory): MenuItem {
  return {
    id: p.slug,
    name: p.name,
    blurb: p.blurb,
    price: Number(p.basePrice),
    category: p.category.name,
    badge: deriveBadge(p),
    imageUrl: imageUrlOf(p.imageId),
  };
}

/**
 * Featured drinks for the homepage. Falls back to the static menu if the
 * database is unreachable or has not been seeded yet, so the site never breaks.
 */
export async function getFeaturedProducts(): Promise<MenuItem[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { isFeatured: true, isAvailable: true, isArchived: false },
      orderBy: { sortOrder: "asc" },
      include: { category: true },
    });
    return rows.length ? rows.map(toMenuItem) : featuredMenu;
  } catch (error) {
    console.warn(
      "[products] Database unavailable — serving static menu fallback.",
      error instanceof Error ? error.message : error,
    );
    return featuredMenu;
  }
}

/** The full available menu, ordered by category then product. */
export async function getFullMenu(): Promise<MenuItem[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { isAvailable: true, isArchived: false },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: { category: true },
    });
    return rows.length ? rows.map(toMenuItem) : featuredMenu;
  } catch (error) {
    console.warn(
      "[products] Database unavailable — serving static menu fallback.",
      error instanceof Error ? error.message : error,
    );
    return featuredMenu;
  }
}

// ─────────────────────────────────────────────────────────────────────────
// Orderable products (full detail for the /order flow)
// ─────────────────────────────────────────────────────────────────────────

export type OrderableOption = {
  id: string;
  name: string;
  /** ABSOLUTE: the line's base price. ADD: added to the line price. */
  price: number;
  isDefault: boolean;
  soldOut: boolean;
};

export type OrderableOptionGroup = {
  id: string;
  name: string;
  pricingMode: "ABSOLUTE" | "ADD";
  required: boolean;
  minSelect: number;
  maxSelect: number;
  options: OrderableOption[];
};

export type OrderableProduct = {
  slug: string;
  name: string;
  blurb: string;
  basePrice: number;
  /** Cheapest achievable price, for the "from ₱X" label. */
  fromPrice: number;
  category: string;
  badge?: string;
  imageUrl: string | null;
  imageFit: "CONTAIN" | "COVER";
  imageFocal: { x: number; y: number };
  optionGroups: OrderableOptionGroup[];
};

type FullProduct = Product & {
  category: Category;
  optionGroups: (OptionGroup & { options: Option[] })[];
  image: { fit: "CONTAIN" | "COVER"; focalX: number; focalY: number } | null;
};

function toOrderable(p: FullProduct): OrderableProduct {
  const basePrice = Number(p.basePrice);
  const optionGroups: OrderableOptionGroup[] = p.optionGroups
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((g) => ({
      id: g.id,
      name: g.name,
      pricingMode: g.pricingMode,
      required: g.required,
      minSelect: g.minSelect,
      maxSelect: g.maxSelect,
      options: g.options
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((o) => ({
          id: o.id,
          name: o.name,
          price: Number(o.price),
          isDefault: o.isDefault,
          soldOut: !o.isAvailable || o.stock === 0,
        })),
    }));

  // "From" price: an ABSOLUTE group replaces the base, so start from the
  // cheapest available option there; otherwise the product's base price.
  const absoluteGroups = optionGroups.filter((g) => g.pricingMode === "ABSOLUTE");
  const fromPrice = absoluteGroups.length
    ? absoluteGroups.reduce((sum, g) => {
        const pool = g.options.filter((o) => !o.soldOut);
        const prices = (pool.length ? pool : g.options).map((o) => o.price);
        return sum + (prices.length ? Math.min(...prices) : 0);
      }, 0)
    : basePrice;

  return {
    slug: p.slug,
    name: p.name,
    blurb: p.blurb,
    basePrice,
    fromPrice,
    category: p.category.name,
    badge: deriveBadge(p),
    imageUrl: imageUrlOf(p.imageId),
    imageFit: p.image?.fit ?? "CONTAIN",
    imageFocal: { x: p.image?.focalX ?? 0.5, y: p.image?.focalY ?? 0.5 },
    optionGroups,
  };
}

/**
 * Products with their option groups for the order page. Returns [] if the DB is
 * down — you can't take an order without it.
 */
export async function getOrderableProducts(): Promise<OrderableProduct[]> {
  try {
    const rows = await prisma.product.findMany({
      where: { isAvailable: true, isArchived: false },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: {
        category: true,
        optionGroups: { include: { options: true }, orderBy: { sortOrder: "asc" } },
        image: { select: { fit: true, focalX: true, focalY: true } },
      },
    });
    return rows.map(toOrderable);
  } catch (error) {
    console.warn(
      "[products] Database unavailable — cannot load orderable products.",
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}
