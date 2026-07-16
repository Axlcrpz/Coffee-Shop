import type { OrderableProduct } from "@/lib/products";
import { brand } from "@/lib/brand";
import { SmartImage } from "@/components/ui/SmartImage";
import { AddToCart } from "./AddToCart";

function groupByCategory(products: OrderableProduct[]) {
  const groups: { category: string; items: OrderableProduct[] }[] = [];
  for (const product of products) {
    let group = groups.find((g) => g.category === product.category);
    if (!group) {
      group = { category: product.category, items: [] };
      groups.push(group);
    }
    group.items.push(product);
  }
  return groups;
}

export function OrderMenu({ products }: { products: OrderableProduct[] }) {
  if (products.length === 0) {
    return (
      <div className="rounded-3xl border border-coffee/10 bg-cream/60 p-12 text-center">
        <p className="text-espresso/70">
          The menu is temporarily unavailable. Please try again in a moment.
        </p>
      </div>
    );
  }

  const groups = groupByCategory(products);

  return (
    <div className="space-y-16">
      {groups.map((group) => (
        <section key={group.category}>
          <h2 className="mb-6 font-serif text-2xl font-semibold tracking-tightest text-espresso">
            {group.category}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {group.items.map((product) => (
              <article
                key={product.slug}
                className="flex flex-col rounded-3xl border border-coffee/10 bg-ivory p-7 shadow-soft"
              >
                {product.imageUrl && (
                  <SmartImage
                    src={product.imageUrl}
                    alt={product.name}
                    fit={product.imageFit === "COVER" ? "cover" : "contain"}
                    focal={product.imageFocal}
                    className="mb-4 aspect-[4/3] w-full rounded-2xl"
                  />
                )}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-semibold text-espresso">{product.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-espresso/70">
                      {product.blurb}
                    </p>
                  </div>
                  {product.badge && (
                    <span className="shrink-0 rounded-full bg-gold/30 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-coffee">
                      {product.badge}
                    </span>
                  )}
                </div>

                <p className="mt-4 font-serif text-lg text-espresso">
                  from {brand.currency}
                  {product.fromPrice}
                </p>

                <AddToCart product={product} />
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
