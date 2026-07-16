import { prisma } from "@/lib/prisma";

type DateRange = { gte?: Date; lte?: Date };

function cell(v: unknown): string {
  const s = v == null ? "" : String(v);
  return `"${s.replace(/"/g, '""')}"`;
}

// Prepend a BOM so Excel opens UTF-8 (₱, accents) correctly.
export function toCsv(header: string[], rows: (string | number | null)[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

export function parseRange(url: URL): DateRange | undefined {
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!from && !to) return undefined;
  const range: DateRange = {};
  if (from) range.gte = new Date(from);
  if (to) {
    const d = new Date(to);
    d.setHours(23, 59, 59, 999);
    range.lte = d;
  }
  return range;
}

export async function ordersCsv(range?: DateRange): Promise<string> {
  const orders = await prisma.order.findMany({
    where: range ? { createdAt: range } : {},
    orderBy: { createdAt: "desc" },
  });
  const header = [
    "Order #",
    "Date",
    "Status",
    "Type",
    "Table",
    "Customer",
    "Phone",
    "Email",
    "Subtotal",
    "Total",
  ];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt.toISOString(),
    o.status,
    o.type,
    o.tableNumber ?? "",
    o.customerName,
    o.customerPhone ?? "",
    o.customerEmail ?? "",
    Number(o.subtotal),
    Number(o.total),
  ]);
  return toCsv(header, rows);
}

export async function salesCsv(range?: DateRange): Promise<string> {
  const orders = await prisma.order.findMany({
    where: { AND: [{ status: { not: "CANCELLED" } }, ...(range ? [{ createdAt: range }] : [])] },
    select: { total: true, createdAt: true },
  });
  const byDay = new Map<string, { orders: number; revenue: number }>();
  for (const o of orders) {
    const k = o.createdAt.toISOString().slice(0, 10);
    const c = byDay.get(k) ?? { orders: 0, revenue: 0 };
    c.orders += 1;
    c.revenue += Number(o.total);
    byDay.set(k, c);
  }
  const sorted = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  return toCsv(
    ["Date", "Orders", "Revenue"],
    sorted.map(([d, v]) => [d, v.orders, v.revenue]),
  );
}
