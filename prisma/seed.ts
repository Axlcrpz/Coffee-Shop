import {
  PrismaClient,
  type Badge,
  type PaymentChannel,
  type PaymentMethodKind,
  type PricingMode,
} from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  { name: "Espresso", slug: "espresso", sortOrder: 1, description: "Pulled-to-order classics." },
  { name: "Specialty", slug: "specialty", sortOrder: 2, description: "Our signature house drinks." },
  { name: "Cold", slug: "cold", sortOrder: 3, description: "Iced and slow-steeped." },
  { name: "Non-Coffee", slug: "non-coffee", sortOrder: 4, description: "For the non-coffee crowd." },
  { name: "Meals", slug: "meals", sortOrder: 5, description: "Rice bowls, pasta, sandwiches." },
  { name: "Desserts", slug: "desserts", sortOrder: 6, description: "Cakes, pastries, sweets." },
  { name: "Merch", slug: "merch", sortOrder: 7, description: "Take a little BREWfromHOME home." },
];

type SeedOption = { name: string; price?: number; isDefault?: boolean };
type SeedGroup = {
  name: string;
  mode: PricingMode;
  required?: boolean;
  min?: number;
  max?: number;
  options: SeedOption[];
};
type SeedProduct = {
  slug: string;
  name: string;
  blurb: string;
  basePrice: number;
  category: string;
  badge?: Badge;
  featured?: boolean;
  groups?: SeedGroup[];
};

// Reusable groups. Note ABSOLUTE "Size" carries owner-defined absolute prices —
// no system-generated deltas anywhere.
const size = (s: number, m: number, l: number): SeedGroup => ({
  name: "Size",
  mode: "ABSOLUTE",
  required: true,
  max: 1,
  options: [
    { name: "Small", price: s },
    { name: "Medium", price: m, isDefault: true },
    { name: "Large", price: l },
  ],
});
const temperature: SeedGroup = {
  name: "Temperature",
  mode: "ADD",
  required: true,
  max: 1,
  options: [{ name: "Hot", isDefault: true }, { name: "Iced" }],
};
const sugar: SeedGroup = {
  name: "Sugar level",
  mode: "ADD",
  required: true,
  max: 1,
  options: [{ name: "0%" }, { name: "50%", isDefault: true }, { name: "100%" }],
};
const addOns: SeedGroup = {
  name: "Add-ons",
  mode: "ADD",
  max: 3,
  options: [
    { name: "Extra espresso shot", price: 30 },
    { name: "Oat milk", price: 25 },
    { name: "Caramel drizzle", price: 20 },
  ],
};

const products: SeedProduct[] = [
  // Beverages — ABSOLUTE size + choices + add-ons.
  {
    slug: "spanish-latte",
    name: "Spanish Latte",
    blurb: "Velvety espresso folded into sweet condensed milk. Our quiet best-seller.",
    basePrice: 120,
    category: "specialty",
    badge: "BEST_SELLER",
    featured: true,
    groups: [size(120, 140, 160), temperature, sugar, addOns],
  },
  {
    slug: "caramel-macchiato",
    name: "Caramel Macchiato",
    blurb: "Layered espresso, steamed milk, and a slow ribbon of house caramel.",
    basePrice: 130,
    category: "specialty",
    badge: "SIGNATURE",
    featured: true,
    groups: [size(130, 150, 170), temperature, addOns],
  },
  {
    slug: "cappuccino",
    name: "Cappuccino",
    blurb: "Equal parts espresso, steamed milk, and a cloud of microfoam.",
    basePrice: 110,
    category: "espresso",
    featured: true,
    groups: [size(110, 130, 150), temperature],
  },
  {
    slug: "cold-brew",
    name: "Slow Cold Brew",
    blurb: "Steeped 18 hours for a smooth, low-acidity finish. Served over ice.",
    basePrice: 130,
    category: "cold",
    badge: "NEW",
    featured: true,
    groups: [size(130, 150, 170), addOns],
  },
  // Single fixed price — no options at all.
  {
    slug: "espresso",
    name: "Espresso",
    blurb: "A single, honest shot. Bold, balanced, and pulled to order.",
    basePrice: 90,
    category: "espresso",
    featured: true,
  },
  {
    slug: "hot-choco",
    name: "Home Hot Chocolate",
    blurb: "Dark chocolate melted into warm milk — the taste of a slow morning.",
    basePrice: 120,
    category: "non-coffee",
    groups: [size(120, 140, 160)],
  },
  // Non-beverage examples that prove the model isn't coffee-centric.
  {
    slug: "cheesecake-slice",
    name: "Classic Cheesecake Slice",
    blurb: "New York–style, dense and creamy. Sold by the slice.",
    basePrice: 150,
    category: "desserts",
  },
  {
    slug: "chicken-rice-bowl",
    name: "Chicken Rice Bowl",
    blurb: "Glazed chicken over garlic rice. Add extras to make it a meal.",
    basePrice: 160,
    category: "meals",
    groups: [
      {
        name: "Make it a meal",
        mode: "ADD",
        max: 2,
        options: [
          { name: "Extra rice", price: 20 },
          { name: "Iced tea", price: 35 },
        ],
      },
    ],
  },
  {
    slug: "tote-bag",
    name: "BREWfromHOME Tote",
    blurb: "Heavyweight canvas tote with the house mark. One size.",
    basePrice: 350,
    category: "merch",
    groups: [
      {
        name: "Color",
        mode: "ADD",
        required: true,
        max: 1,
        options: [{ name: "Black", isDefault: true }, { name: "Natural" }],
      },
    ],
  },
];

async function main() {
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
  }
  const cats = await prisma.category.findMany();
  const categoryBySlug = new Map(cats.map((c) => [c.slug, c]));

  let order = 0;
  for (const p of products) {
    order += 1;
    const category = categoryBySlug.get(p.category);
    if (!category) throw new Error(`No category "${p.category}" for product ${p.slug}`);

    const scalars = {
      name: p.name,
      blurb: p.blurb,
      basePrice: p.basePrice,
      badge: p.badge ?? null,
      isFeatured: p.featured ?? false,
      sortOrder: order,
      categoryId: category.id,
    };
    const saved = await prisma.product.upsert({
      where: { slug: p.slug },
      update: scalars,
      create: { slug: p.slug, ...scalars },
    });

    // Replace option groups so re-seeding always matches the definition.
    await prisma.optionGroup.deleteMany({ where: { productId: saved.id } });
    const groups = p.groups ?? [];
    for (let gi = 0; gi < groups.length; gi++) {
      const g = groups[gi];
      await prisma.optionGroup.create({
        data: {
          productId: saved.id,
          name: g.name,
          pricingMode: g.mode,
          required: g.required ?? false,
          minSelect: g.min ?? 0,
          maxSelect: g.max ?? 1,
          sortOrder: gi,
          options: {
            create: g.options.map((o, oi) => ({
              name: o.name,
              price: o.price ?? 0,
              isDefault: o.isDefault ?? false,
              sortOrder: oi,
            })),
          },
        },
      });
    }
  }

  // Payment methods (idempotent by name).
  const paymentMethods: {
    name: string;
    kind: PaymentMethodKind;
    channel: PaymentChannel;
    accountName?: string;
    accountNumber?: string;
    instructions: string;
    priority: number;
  }[] = [
    {
      name: "GCash",
      kind: "GCASH",
      channel: "ONLINE",
      accountName: "BREWfromHOME",
      accountNumber: "0917 000 0000",
      instructions: "Send the exact total to our GCash, then upload your receipt below.",
      priority: 1,
    },
    {
      name: "Maya",
      kind: "MAYA",
      channel: "ONLINE",
      accountName: "BREWfromHOME",
      accountNumber: "0917 000 0000",
      instructions: "Send the exact total via Maya, then upload your receipt below.",
      priority: 2,
    },
    {
      name: "Cash",
      kind: "CASH",
      channel: "STORE",
      instructions: "Pay in cash when you pick up or receive your order.",
      priority: 3,
    },
  ];
  for (const pm of paymentMethods) {
    const existing = await prisma.paymentMethod.findFirst({ where: { name: pm.name } });
    if (existing) await prisma.paymentMethod.update({ where: { id: existing.id }, data: pm });
    else await prisma.paymentMethod.create({ data: pm });
  }

  // No staff accounts are seeded — the first Owner is created via /setup.
  const staffCount = await prisma.user.count();
  console.log(
    `✓ Seed complete: ${categories.length} categories, ${products.length} products, ${paymentMethods.length} payment methods.`,
  );
  if (staffCount === 0) {
    console.log("  No staff accounts yet → open /setup to create the first Owner.");
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
