/**
 * Dev helper: create a few sample active orders so the staff board
 * (/admin/orders) has something to work with. Run: `npm run db:demo-orders`.
 * Not used in production.
 */
import { PrismaClient, type OrderStatus, type FulfillmentType } from "@prisma/client";

const prisma = new PrismaClient();

function orderNumber(): string {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  return `BFH-${date}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

type Sample = {
  name: string;
  type: FulfillmentType;
  status: OrderStatus;
  items: { name: string; price: number; qty: number }[];
};

const samples: Sample[] = [
  {
    name: "Maria Santos",
    type: "PICKUP",
    status: "PLACED",
    items: [
      { name: "Spanish Latte (Medium) + Caramel drizzle", price: 170, qty: 1 },
      { name: "Cappuccino (Large)", price: 160, qty: 2 },
    ],
  },
  {
    name: "Jose Cruz",
    type: "DINE_IN",
    status: "PLACED",
    items: [{ name: "Espresso (Medium)", price: 110, qty: 1 }],
  },
  {
    name: "Lia Reyes",
    type: "PICKUP",
    status: "BREWING",
    items: [{ name: "Slow Cold Brew (Large)", price: 170, qty: 1 }],
  },
  {
    name: "Ben Tan",
    type: "DINE_IN",
    status: "READY",
    items: [{ name: "Home Hot Chocolate (Medium) + Oat milk", price: 165, qty: 1 }],
  },
];

async function main() {
  for (const s of samples) {
    const subtotal = s.items.reduce((t, i) => t + i.price * i.qty, 0);
    await prisma.order.create({
      data: {
        orderNumber: orderNumber(),
        status: s.status,
        type: s.type,
        customerName: s.name,
        subtotal,
        total: subtotal,
        items: {
          create: s.items.map((i) => ({
            productName: i.name,
            unitPrice: i.price,
            quantity: i.qty,
            lineTotal: i.price * i.qty,
          })),
        },
      },
    });
  }
  console.log(`✓ Created ${samples.length} demo orders.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
