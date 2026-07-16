import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Table QR codes" };

export default async function AdminQrPage({
  searchParams,
}: {
  searchParams: { tables?: string };
}) {
  await requireStaff("MANAGER");

  const count = Math.min(40, Math.max(1, Math.floor(Number(searchParams.tables)) || 12));
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const base = `${proto}://${host}`;

  const tables = await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const n = i + 1;
      const url = `${base}/order?table=${n}`;
      const dataUrl = await QRCode.toDataURL(url, {
        width: 240,
        margin: 1,
        color: { dark: "#4B3621", light: "#F8F7F3" },
      });
      return { n, url, dataUrl };
    }),
  );

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">
        Table QR codes
      </h1>
      <p className="mt-1 text-sm text-espresso/60">
        Print and place on each table — scanning opens the menu pre-set to that table for dine-in.
      </p>
      <p className="mt-1 text-xs text-espresso/40">
        Links use <span className="font-medium">{base}</span> — set this to your public domain in
        production. Showing {count} tables (add <code>?tables=N</code> to the URL to change).
      </p>

      <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {tables.map((t) => (
          <div
            key={t.n}
            className="rounded-2xl border border-coffee/10 bg-ivory p-5 text-center shadow-soft"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.dataUrl} alt={`Table ${t.n} QR code`} className="mx-auto h-40 w-40" />
            <p className="mt-3 font-serif text-lg text-espresso">Table {t.n}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
