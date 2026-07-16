import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireStaff } from "@/lib/auth";
import { getAnalytics } from "@/lib/analytics";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Analytics" };

const peso = (n: number) => `${brand.currency}${Math.round(n).toLocaleString()}`;

export default async function AnalyticsPage() {
  await requireStaff("MANAGER");
  const a = await getAnalytics();

  const maxDay = Math.max(1, ...a.ordersByDay.map((d) => d.revenue));
  const maxProd = Math.max(1, ...a.topProducts.map((p) => p.qty));
  const maxHour = Math.max(1, ...a.peakHours.map((h) => h.orders));
  const maxStatus = Math.max(1, ...a.statusBreakdown.map((s) => s.count));

  const kpis = [
    { label: "Total revenue", value: peso(a.revenueTotal) },
    { label: "Today", value: peso(a.revenueToday) },
    { label: "Last 7 days", value: peso(a.revenue7d) },
    { label: "Orders", value: a.orderCount.toLocaleString() },
    { label: "Avg order value", value: peso(a.aov) },
    { label: "Completed", value: a.completedCount.toLocaleString() },
  ];

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Analytics</h1>
      <p className="mt-1 text-sm text-espresso/60">Sales performance at a glance (excludes cancelled orders).</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-coffee/10 bg-cream/50 p-5">
            <p className="font-serif text-2xl text-espresso">{k.value}</p>
            <p className="mt-1 text-xs text-espresso/60">{k.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Revenue — last 14 days">
          <div className="flex h-44 items-end gap-1.5">
            {a.ordersByDay.map((d) => (
              <div
                key={d.day}
                className="flex flex-1 flex-col items-center gap-1"
                title={`${d.day}: ${peso(d.revenue)} · ${d.orders} orders`}
              >
                <div
                  className="w-full rounded-t bg-coffee/70"
                  style={{ height: `${(d.revenue / maxDay) * 100}%`, minHeight: d.revenue > 0 ? 4 : 0 }}
                />
                <span className="text-[9px] text-espresso/40">{d.day}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Top products">
          {a.topProducts.length === 0 ? (
            <Empty />
          ) : (
            <div className="space-y-2.5">
              {a.topProducts.map((p) => (
                <div key={p.name}>
                  <div className="flex justify-between text-sm">
                    <span className="text-espresso/80">{p.name}</span>
                    <span className="text-espresso/50">
                      {p.qty} · {peso(p.revenue)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-cream">
                    <div className="h-2 rounded-full bg-gold" style={{ width: `${(p.qty / maxProd) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Orders by status">
          {a.statusBreakdown.length === 0 ? (
            <Empty />
          ) : (
            <div className="space-y-2.5">
              {a.statusBreakdown.map((s) => (
                <div key={s.status}>
                  <div className="flex justify-between text-sm">
                    <span className="text-espresso/80">{s.status}</span>
                    <span className="text-espresso/50">{s.count}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-cream">
                    <div
                      className="h-2 rounded-full bg-coffee/60"
                      style={{ width: `${(s.count / maxStatus) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Peak hours">
          <div className="flex h-32 items-end gap-0.5">
            {a.peakHours.map((h) => (
              <div
                key={h.hour}
                className="flex flex-1 flex-col items-center"
                title={`${h.hour}:00 — ${h.orders} orders`}
              >
                <div
                  className="w-full rounded-t bg-coffee/50"
                  style={{ height: `${(h.orders / maxHour) * 100}%`, minHeight: h.orders > 0 ? 3 : 0 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[9px] text-espresso/40">
            <span>12a</span>
            <span>6a</span>
            <span>12p</span>
            <span>6p</span>
            <span>11p</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-coffee/10 bg-ivory p-6">
      <h2 className="mb-4 font-serif text-lg font-semibold text-espresso">{title}</h2>
      {children}
    </div>
  );
}

function Empty() {
  return <p className="py-8 text-center text-sm text-espresso/40">No data yet.</p>;
}
