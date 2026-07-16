/**
 * Static menu data — now the typed *fallback* and the seed source.
 *
 * Phase 2 moves the menu into MySQL (see prisma/schema.prisma). The data-access
 * layer in `lib/products.ts` reads from the database and falls back to this
 * array if the DB is unreachable or not yet seeded, so the marketing site never
 * breaks. `prisma/seed.ts` imports this array to populate the database.
 * Prices are in PHP (see `brand.currency`).
 */

export type MenuBadge = "Best Seller" | "Signature" | "Seasonal" | "New";

export type MenuItem = {
  id: string;
  name: string;
  blurb: string;
  price: number;
  /** Category name. Free-form string now that categories live in the DB. */
  category: string;
  badge?: string;
  imageUrl?: string | null;
};

export const featuredMenu: MenuItem[] = [
  {
    id: "spanish-latte",
    name: "Spanish Latte",
    blurb: "Velvety espresso folded into sweet condensed milk. Our quiet best-seller.",
    price: 130,
    category: "Specialty",
    badge: "Best Seller",
  },
  {
    id: "caramel-macchiato",
    name: "Caramel Macchiato",
    blurb: "Layered espresso, steamed milk, and a slow ribbon of house caramel.",
    price: 140,
    category: "Specialty",
    badge: "Signature",
  },
  {
    id: "cappuccino",
    name: "Cappuccino",
    blurb: "Equal parts espresso, steamed milk, and a cloud of microfoam.",
    price: 120,
    category: "Espresso",
  },
  {
    id: "cold-brew",
    name: "Slow Cold Brew",
    blurb: "Steeped 18 hours for a smooth, low-acidity finish. Served over ice.",
    price: 130,
    category: "Cold",
    badge: "New",
  },
  {
    id: "espresso",
    name: "Espresso",
    blurb: "A single, honest shot. Bold, balanced, and pulled to order.",
    price: 90,
    category: "Espresso",
  },
  {
    id: "hot-choco",
    name: "Home Hot Chocolate",
    blurb: "Dark chocolate melted into warm milk — the taste of a slow morning.",
    price: 120,
    category: "Non-Coffee",
  },
];
