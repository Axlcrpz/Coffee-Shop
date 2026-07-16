import type { Metadata } from "next";
import { getOrderableProducts } from "@/lib/products";
import { Container } from "@/components/ui/Container";
import { OrderMenu } from "@/components/order/OrderMenu";
import { DineInBanner } from "@/components/order/DineInBanner";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order",
  description: "Order ahead from BREWfromHOME — pick up or dine in.",
};

export default async function OrderPage({
  searchParams,
}: {
  searchParams: { table?: string };
}) {
  const products = await getOrderableProducts();
  const table =
    typeof searchParams.table === "string"
      ? searchParams.table.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 12) || null
      : null;

  return (
    <main className="pb-28">
      <section className="ambient-canvas">
        <Container className="py-16 sm:py-20">
          {table && <DineInBanner table={table} />}
          <p className="eyebrow">{table ? "Order from your table" : "Order ahead"}</p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-tight tracking-tightest text-espresso sm:text-5xl">
            Build your order.
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-espresso/70">
            {table
              ? "Pick your drinks — we'll bring them right to your table."
              : "Pick your drinks, choose a size, add a little extra. Pay and collect at the counter — your cup, your way."}
          </p>
        </Container>
      </section>

      <Container className="mt-12">
        <OrderMenu products={products} />
      </Container>
    </main>
  );
}
