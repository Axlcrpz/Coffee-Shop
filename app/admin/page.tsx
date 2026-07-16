import Link from "next/link";
import { BarChart3, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";
import { getLowStockCount } from "@/lib/inventory";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const user = await requireStaff();

  const [activeProducts, activeOrders, lowStock, pendingReviews] = await Promise.all([
    prisma.product.count({ where: { isArchived: false } }),
    prisma.order.count({ where: { status: { in: ["PLACED", "BREWING", "READY"] } } }),
    getLowStockCount(),
    prisma.review.count({ where: { isApproved: false } }).catch(() => 0),
  ]);

  const stats = [
    { label: "Active products", value: activeProducts, href: "/admin/menu", alert: false },
    { label: "Active orders", value: activeOrders, href: "/admin/orders", alert: false },
    { label: "Low on stock", value: lowStock, href: "/admin/inventory", alert: lowStock > 0 },
    {
      label: "Reviews to moderate",
      value: pendingReviews,
      href: "/admin/reviews",
      alert: pendingReviews > 0,
    },
  ];

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">
        Welcome back, {user.name.split(" ")[0]}.
      </h1>
      <p className="mt-2 text-espresso/60">Your shop at a glance.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className={cn(
              "rounded-2xl border p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift",
              s.alert ? "border-red-200 bg-red-50/60" : "border-coffee/10 bg-cream/50",
            )}
          >
            <p className={cn("font-serif text-3xl", s.alert ? "text-red-600" : "text-espresso")}>
              {s.value}
            </p>
            <p className="mt-1 text-sm text-espresso/60">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/admin/menu/new"
          className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-sm font-medium text-ivory shadow-soft transition-all hover:bg-coffee hover:shadow-lift"
        >
          <Plus size={16} /> Add menu item
        </Link>
        <Link
          href="/admin/analytics"
          className="inline-flex items-center gap-2 rounded-full border border-coffee/20 px-5 py-2.5 text-sm text-espresso transition-colors hover:bg-cream"
        >
          <BarChart3 size={16} /> View analytics
        </Link>
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 rounded-full border border-coffee/20 px-5 py-2.5 text-sm text-espresso transition-colors hover:bg-cream"
        >
          Order board
        </Link>
      </div>
    </div>
  );
}
