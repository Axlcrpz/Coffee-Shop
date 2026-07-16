"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import type { AdminProduct } from "@/lib/menu-admin";
import { brand } from "@/lib/brand";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";
import {
  deleteProduct,
  moveProduct,
  setArchived,
  setAvailability,
} from "@/app/admin/menu/actions";
import { cn } from "@/lib/utils";

type Category = { id: string; name: string };

const iconBtn =
  "grid h-8 w-8 place-items-center rounded-full text-espresso/60 transition-colors hover:bg-cream hover:text-espresso disabled:opacity-40";

export function MenuTable({
  products,
  categories,
}: {
  products: AdminProduct[];
  categories: Category[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [showArchived, setShowArchived] = useState(false);

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        if (!showArchived && p.isArchived) return false;
        if (cat !== "all" && p.categoryId !== cat) return false;
        if (q && !`${p.name} ${p.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase()))
          return false;
        return true;
      }),
    [products, q, cat, showArchived],
  );

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg?: string) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        if (msg) toast("success", msg);
        router.refresh();
      } else {
        toast("error", res.error || "Something went wrong");
      }
    });

  return (
    <div className="p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Menu</h1>
          <p className="mt-1 text-sm text-espresso/60">
            {filtered.length} item{filtered.length === 1 ? "" : "s"}
          </p>
        </div>
        <Link
          href="/admin/menu/new"
          className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-sm font-medium text-ivory shadow-soft transition-all hover:bg-coffee hover:shadow-lift"
        >
          <Plus size={16} /> Add menu item
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-espresso/40" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search…"
            className="h-10 rounded-full border border-coffee/20 bg-ivory pl-9 pr-4 text-sm focus:border-coffee focus:outline-none"
          />
        </div>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="h-10 rounded-full border border-coffee/20 bg-ivory px-4 text-sm focus:border-coffee focus:outline-none"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-espresso/70">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          Show archived
        </label>
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length === 0 && (
          <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
            No items match.
          </p>
        )}
        {filtered.map((p) => (
          <div
            key={p.id}
            className={cn(
              "flex flex-wrap items-center gap-4 rounded-2xl border border-coffee/10 bg-cream/40 p-4",
              p.isArchived && "opacity-60",
            )}
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-ivory">
              {p.imageId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/images/${p.imageId}`}
                  alt=""
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="grid h-full w-full place-items-center text-[10px] text-espresso/30">
                  No image
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="font-medium text-espresso">{p.name}</p>
              <p className="text-xs text-espresso/50">
                {p.categoryName} · {brand.currency}
                {p.price}
                {p.prepTimeMinutes ? ` · ${p.prepTimeMinutes}m` : ""}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {!p.isAvailable && <Chip tone="muted">Unavailable</Chip>}
                {p.isFeatured && <Chip tone="gold">Featured</Chip>}
                {p.isBestSeller && <Chip tone="gold">Best Seller</Chip>}
                {p.isSeasonal && <Chip tone="gold">Seasonal</Chip>}
                {p.isLimitedEdition && <Chip tone="gold">Limited</Chip>}
                {p.isArchived && <Chip tone="red">Archived</Chip>}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                className={iconBtn}
                disabled={pending}
                aria-label="Move up"
                onClick={() => run(() => moveProduct(p.id, "up"))}
              >
                <ArrowUp size={16} />
              </button>
              <button
                className={iconBtn}
                disabled={pending}
                aria-label="Move down"
                onClick={() => run(() => moveProduct(p.id, "down"))}
              >
                <ArrowDown size={16} />
              </button>
              <button
                className={iconBtn}
                disabled={pending}
                aria-label={p.isAvailable ? "Make unavailable" : "Make available"}
                onClick={() =>
                  run(
                    () => setAvailability(p.id, !p.isAvailable),
                    p.isAvailable ? "Marked unavailable" : "Marked available",
                  )
                }
              >
                {p.isAvailable ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
              <Link href={`/admin/menu/${p.id}/edit`} className={iconBtn} aria-label="Edit">
                <Pencil size={16} />
              </Link>
              <button
                className={iconBtn}
                disabled={pending}
                aria-label={p.isArchived ? "Restore" : "Archive"}
                onClick={() =>
                  run(
                    () => setArchived(p.id, !p.isArchived),
                    p.isArchived ? "Restored" : "Archived",
                  )
                }
              >
                {p.isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
              </button>
              <ConfirmButton
                className={cn(iconBtn, "hover:bg-red-50 hover:text-red-600")}
                title={`Delete "${p.name}"?`}
                message="This permanently removes the item. Past orders keep their record."
                confirmLabel="Delete"
                onConfirm={async () => {
                  const res = await deleteProduct(p.id);
                  if (res.ok) {
                    toast("success", "Deleted.");
                    router.refresh();
                  } else {
                    toast("error", res.error || "Failed");
                  }
                }}
              >
                <Trash2 size={16} />
              </ConfirmButton>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Chip({ tone, children }: { tone: "gold" | "muted" | "red"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
        tone === "gold" && "bg-gold/30 text-coffee",
        tone === "muted" && "bg-espresso/10 text-espresso/60",
        tone === "red" && "bg-red-100 text-red-700",
      )}
    >
      {children}
    </span>
  );
}
