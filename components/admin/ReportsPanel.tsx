"use client";

import { useState } from "react";
import { Download } from "lucide-react";

const inputClass =
  "mt-1 rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function ReportsPanel() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  const qs = q.toString() ? `?${q.toString()}` : "";

  const exports = [
    { href: `/api/admin/reports/orders${qs}`, title: "Orders export", desc: "Every order with totals & status" },
    { href: `/api/admin/reports/sales${qs}`, title: "Daily sales summary", desc: "Revenue and order count by day" },
  ];

  return (
    <div className="max-w-2xl p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Reports</h1>
      <p className="mt-1 text-sm text-espresso/60">
        Export your data as CSV — opens in Excel, Google Sheets, or Numbers.
      </p>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <label className="flex flex-col text-sm text-espresso/70">
          From
          <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-col text-sm text-espresso/70">
          To
          <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {exports.map((e) => (
          <a
            key={e.href}
            href={e.href}
            className="flex items-start gap-3 rounded-2xl border border-coffee/10 bg-cream/40 p-5 transition-all hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-espresso text-ivory">
              <Download size={18} />
            </span>
            <span>
              <span className="block font-medium text-espresso">{e.title}</span>
              <span className="block text-xs text-espresso/60">{e.desc}</span>
            </span>
          </a>
        ))}
      </div>

      <p className="mt-4 text-xs text-espresso/40">
        The date range applies to both exports (leave blank for all time). PDF/Excel formats are
        planned — CSV opens cleanly everywhere.
      </p>
    </div>
  );
}
