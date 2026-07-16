"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import type { AdminProduct, OptionGroupInput, OptionInput } from "@/lib/menu-admin";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";
import { ImageUploader } from "./ImageUploader";
import { createProduct, updateProduct, type ProductInput } from "@/app/admin/menu/actions";

type Category = { id: string; name: string };

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";
const smallInput =
  "rounded-lg border border-coffee/20 bg-ivory px-3 py-2 text-sm text-espresso focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

const emptyOption = (): OptionInput => ({
  name: "",
  price: 0,
  isDefault: false,
  isAvailable: true,
  stock: null,
});

const emptyGroup = (): OptionGroupInput => ({
  name: "",
  pricingMode: "ADD",
  required: false,
  minSelect: 0,
  maxSelect: 1,
  options: [emptyOption()],
});

export function ProductForm({
  categories,
  initial,
}: {
  categories: Category[];
  initial: AdminProduct | null;
}) {
  const router = useRouter();
  const toast = useToast();

  const [name, setName] = useState(initial?.name ?? "");
  const [blurb, setBlurb] = useState(initial?.blurb ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories[0]?.id ?? "");
  const [imageId, setImageId] = useState<string | null>(initial?.imageId ?? null);
  const [isAvailable, setAvailable] = useState(initial?.isAvailable ?? true);
  const [isFeatured, setFeatured] = useState(initial?.isFeatured ?? false);
  const [isBestSeller, setBest] = useState(initial?.isBestSeller ?? false);
  const [isSeasonal, setSeasonal] = useState(initial?.isSeasonal ?? false);
  const [isLimitedEdition, setLimited] = useState(initial?.isLimitedEdition ?? false);
  const [prep, setPrep] = useState(initial?.prepTimeMinutes ? String(initial.prepTimeMinutes) : "");
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [sortOrder, setSortOrder] = useState(initial ? String(initial.sortOrder) : "0");
  const [groups, setGroups] = useState<OptionGroupInput[]>(initial?.optionGroups ?? []);
  const [submitting, setSubmitting] = useState(false);

  const patchGroup = (gi: number, patch: Partial<OptionGroupInput>) =>
    setGroups((gs) => gs.map((g, i) => (i === gi ? { ...g, ...patch } : g)));
  const patchOption = (gi: number, oi: number, patch: Partial<OptionInput>) =>
    setGroups((gs) =>
      gs.map((g, i) =>
        i === gi
          ? { ...g, options: g.options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) }
          : g,
      ),
    );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(price);
    if (!name.trim() || !categoryId || !Number.isFinite(priceNum) || priceNum < 0) {
      toast("error", "Please enter a name, category and valid base price.");
      return;
    }
    setSubmitting(true);
    const payload: ProductInput = {
      id: initial?.id,
      name,
      blurb,
      price: priceNum,
      categoryId,
      imageId,
      isAvailable,
      isFeatured,
      isBestSeller,
      isSeasonal,
      isLimitedEdition,
      prepTimeMinutes: prep ? Number(prep) : null,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      sortOrder: Number(sortOrder) || 0,
      optionGroups: groups,
    };
    const res = initial ? await updateProduct(payload) : await createProduct(payload);
    if (res.ok) {
      toast("success", initial ? "Saved." : "Product created.");
      router.push("/admin/menu");
      router.refresh();
    } else {
      toast("error", res.error);
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 sm:p-10">
      <Link
        href="/admin/menu"
        className="inline-flex items-center gap-2 text-sm text-espresso/60 transition-colors hover:text-espresso"
      >
        <ArrowLeft size={16} /> Back to menu
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tightest text-espresso">
        {initial ? "Edit item" : "New item"}
      </h1>

      <form onSubmit={onSubmit} className="mt-8 grid max-w-3xl gap-6">
        <Field label="Image">
          <ImageUploader value={imageId} onChange={setImageId} showFit />
        </Field>

        <Field label="Name *">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>

        <Field label="Description">
          <textarea
            className={inputClass}
            rows={3}
            value={blurb}
            onChange={(e) => setBlurb(e.target.value)}
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-3">
          <Field label={`Base price (${brand.currency}) *`}>
            <input
              className={inputClass}
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
            <p className="mt-1 text-xs text-espresso/40">
              Used when no “sets the price” option is chosen.
            </p>
          </Field>
          <Field label="Category *">
            <select
              className={inputClass}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Prep time (min)">
            <input
              className={inputClass}
              inputMode="numeric"
              value={prep}
              onChange={(e) => setPrep(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Tags (comma-separated)">
            <input
              className={inputClass}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="iced, sweet, signature"
            />
          </Field>
          <Field label="Display order">
            <input
              className={inputClass}
              inputMode="numeric"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </Field>
        </div>

        {/* ── Option groups ─────────────────────────────────────────────── */}
        <Field label="Options (sizes, add-ons, choices…)">
          <p className="-mt-1 mb-3 text-xs text-espresso/50">
            Add only what applies. A group that <strong>sets the price</strong> (e.g. Size) makes each
            option carry its own full price. A group that <strong>adds to the price</strong> (e.g.
            add-ons) adds on top. Leave empty for a single fixed-price product.
          </p>
          <div className="space-y-4">
            {groups.map((g, gi) => (
              <div key={gi} className="rounded-2xl border border-coffee/15 bg-cream/30 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className={cn(smallInput, "flex-1")}
                    placeholder="Group name (e.g. Size, Add-ons)"
                    value={g.name}
                    onChange={(e) => patchGroup(gi, { name: e.target.value })}
                  />
                  <select
                    className={smallInput}
                    value={g.pricingMode}
                    onChange={(e) =>
                      patchGroup(gi, { pricingMode: e.target.value as "ABSOLUTE" | "ADD" })
                    }
                  >
                    <option value="ADD">Adds to price</option>
                    <option value="ABSOLUTE">Sets the price</option>
                  </select>
                  <button
                    type="button"
                    aria-label="Remove group"
                    onClick={() => setGroups((gs) => gs.filter((_, i) => i !== gi))}
                    className="grid h-9 w-9 place-items-center rounded-full text-espresso/50 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-espresso/70">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={g.required}
                      onChange={(e) => patchGroup(gi, { required: e.target.checked })}
                    />
                    Required
                  </label>
                  <label className="flex items-center gap-1.5">
                    Choose up to
                    <input
                      type="number"
                      min={1}
                      className={cn(smallInput, "w-16")}
                      value={g.maxSelect}
                      onChange={(e) =>
                        patchGroup(gi, { maxSelect: Math.max(1, Number(e.target.value) || 1) })
                      }
                    />
                  </label>
                  <span className="text-espresso/40">
                    {g.maxSelect === 1 ? "single choice" : "multiple choice"}
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {g.options.map((o, oi) => (
                    <div key={oi} className="flex flex-wrap items-center gap-2">
                      <input
                        className={cn(smallInput, "min-w-[8rem] flex-1")}
                        placeholder="Option name"
                        value={o.name}
                        onChange={(e) => patchOption(gi, oi, { name: e.target.value })}
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-espresso/40">
                          {g.pricingMode === "ABSOLUTE" ? brand.currency : `+${brand.currency}`}
                        </span>
                        <input
                          className={cn(smallInput, "w-24")}
                          inputMode="decimal"
                          placeholder="0"
                          value={String(o.price)}
                          onChange={(e) =>
                            patchOption(gi, oi, { price: Number(e.target.value) || 0 })
                          }
                        />
                      </div>
                      <label className="flex items-center gap-1 text-xs text-espresso/60">
                        <input
                          type="checkbox"
                          checked={o.isDefault}
                          onChange={(e) => patchOption(gi, oi, { isDefault: e.target.checked })}
                        />
                        Default
                      </label>
                      <label className="flex items-center gap-1 text-xs text-espresso/60">
                        <input
                          type="checkbox"
                          checked={o.isAvailable}
                          onChange={(e) => patchOption(gi, oi, { isAvailable: e.target.checked })}
                        />
                        Available
                      </label>
                      <input
                        className={cn(smallInput, "w-20")}
                        inputMode="numeric"
                        placeholder="stock"
                        value={o.stock ?? ""}
                        onChange={(e) =>
                          patchOption(gi, oi, {
                            stock: e.target.value === "" ? null : Number(e.target.value) || 0,
                          })
                        }
                      />
                      <button
                        type="button"
                        aria-label="Remove option"
                        onClick={() =>
                          patchGroup(gi, { options: g.options.filter((_, j) => j !== oi) })
                        }
                        className="grid h-8 w-8 place-items-center rounded-full text-espresso/40 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => patchGroup(gi, { options: [...g.options, emptyOption()] })}
                    className="inline-flex items-center gap-1 text-xs text-coffee hover:underline"
                  >
                    <Plus size={13} /> Add option
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setGroups((gs) => [...gs, emptyGroup()])}
              className="inline-flex items-center gap-2 rounded-full border border-coffee/20 px-4 py-2 text-sm text-espresso/70 hover:border-coffee/50"
            >
              <Plus size={15} /> Add option group
            </button>
          </div>
        </Field>

        <Field label="Status & badges">
          <div className="flex flex-wrap gap-2">
            <Toggle on={isAvailable} onClick={() => setAvailable((v) => !v)}>Available</Toggle>
            <Toggle on={isFeatured} onClick={() => setFeatured((v) => !v)}>Featured</Toggle>
            <Toggle on={isBestSeller} onClick={() => setBest((v) => !v)}>Best Seller</Toggle>
            <Toggle on={isSeasonal} onClick={() => setSeasonal((v) => !v)}>Seasonal</Toggle>
            <Toggle on={isLimitedEdition} onClick={() => setLimited((v) => !v)}>Limited Edition</Toggle>
          </div>
        </Field>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-full bg-espresso px-8 py-3 text-sm font-medium text-ivory shadow-soft transition-all hover:bg-coffee hover:shadow-lift disabled:opacity-60"
          >
            {submitting ? "Saving…" : initial ? "Save changes" : "Create item"}
          </button>
          <Link
            href="/admin/menu"
            className="rounded-full px-6 py-3 text-sm text-espresso/70 transition-colors hover:bg-cream"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-2 block text-sm font-medium text-espresso">{label}</span>
      {children}
    </div>
  );
}

function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm transition-colors",
        on
          ? "border-espresso bg-espresso text-ivory"
          : "border-coffee/20 text-espresso/60 hover:border-coffee/40",
      )}
    >
      {children}
    </button>
  );
}
