import { prisma } from "@/lib/prisma";

export type Analytics = {
  revenueTotal: number;
  revenueToday: number;
  revenue7d: number;
  orderCount: number;
  completedCount: number;
  aov: number;
  topProducts: { name: string; qty: number; revenue: number }[];
  statusBreakdown: { status: string; count: number }[];
  ordersByDay: { day: string; revenue: number; orders: number }[];
  peakHours: { hour: number; orders: number }[];
};

const EMPTY: Analytics = {
  revenueTotal: 0,
  revenueToday: 0,
  revenue7d: 0,
  orderCount: 0,
  completedCount: 0,
  aov: 0,
  topProducts: [],
  statusBreakdown: [],
  ordersByDay: [],
  peakHours: [],
};

function dayLabel(d: Date) {
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export async function getAnalytics(): Promise<Analytics> {
  try {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 86400000);
    const twoWeeksAgo = new Date(dayStart.getTime() - 13 * 86400000);

    // Real orders = everything except cancelled.
    const orders = await prisma.order.findMany({
      where: { status: { not: "CANCELLED" } },
      select: { total: true, status: true, createdAt: true },
    });

    const revenueTotal = orders.reduce((s, o) => s + Number(o.total), 0);
    const revenueToday = orders
      .filter((o) => o.createdAt >= dayStart)
      .reduce((s, o) => s + Number(o.total), 0);
    const revenue7d = orders
      .filter((o) => o.createdAt >= weekAgo)
      .reduce((s, o) => s + Number(o.total), 0);
    const orderCount = orders.length;
    const completedCount = orders.filter((o) => o.status === "COMPLETED").length;
    const aov = orderCount ? revenueTotal / orderCount : 0;

    const statusGroups = await prisma.order.groupBy({ by: ["status"], _count: true });
    const statusBreakdown = statusGroups
      .map((g) => ({ status: g.status, count: g._count }))
      .sort((a, b) => b.count - a.count);

    const items = await prisma.orderItem.findMany({
      where: { order: { status: { not: "CANCELLED" } } },
      select: { productName: true, quantity: true, lineTotal: true },
    });
    const prodMap = new Map<string, { qty: number; revenue: number }>();
    for (const it of items) {
      // Snapshot names look like "Spanish Latte (Medium) + Caramel" — group by base.
      const base = it.productName.split(" (")[0].split(" + ")[0].trim();
      const cur = prodMap.get(base) ?? { qty: 0, revenue: 0 };
      cur.qty += it.quantity;
      cur.revenue += Number(it.lineTotal);
      prodMap.set(base, cur);
    }
    const topProducts = [...prodMap.entries()]
      .map(([name, v]) => ({ name, qty: v.qty, revenue: v.revenue }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 8);

    const byDay = new Map<string, { revenue: number; orders: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(dayStart.getTime() - i * 86400000);
      byDay.set(dayLabel(d), { revenue: 0, orders: 0 });
    }
    for (const o of orders) {
      if (o.createdAt >= twoWeeksAgo) {
        const cur = byDay.get(dayLabel(o.createdAt));
        if (cur) {
          cur.revenue += Number(o.total);
          cur.orders += 1;
        }
      }
    }
    const ordersByDay = [...byDay.entries()].map(([day, v]) => ({ day, ...v }));

    const hours = new Array(24).fill(0) as number[];
    for (const o of orders) hours[o.createdAt.getHours()] += 1;
    const peakHours = hours.map((orders, hour) => ({ hour, orders }));

    return {
      revenueTotal,
      revenueToday,
      revenue7d,
      orderCount,
      completedCount,
      aov,
      topProducts,
      statusBreakdown,
      ordersByDay,
      peakHours,
    };
  } catch (error) {
    console.warn("[analytics] unavailable:", error instanceof Error ? error.message : error);
    return EMPTY;
  }
}
