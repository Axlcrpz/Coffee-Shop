"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";
import type { InventoryView } from "@/lib/inventory";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";
import {
  adjustStock,
  deleteItem,
  saveItem,
  setArchived,
  type ItemInput,
} from "@/app/admin/inventory/actions";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

type FormState = {
  id?: string;
  name: string;
  unit: string;
  lowStockThreshold: string;
  supplier: string;
  notes: string;
  stock: string;
};

const EMPTY: FormState = {
  id: undefined,
  name: "",
  unit: "pcs",
  lowStockThreshold: "0",
  supplier: "",
  notes: "",
  stock: "0",
};

export function InventoryManager({ initial }: { initial: InventoryView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const editing = Boolean(form.id);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const visible = initial.filter((i) => showArchived || !i.isArchived);
  const lowCount = initial.filter((i) => i.isLow && !i.isArchived).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast("error", "Name is required.");
      return;
    }
    setSubmitting(true);
    const payload: ItemInput = {
      id: form.id,
      name: form.name,
      unit: form.unit,
      lowStockThreshold: Number(form.lowStockThreshold) || 0,
      supplier: form.supplier || null,
      notes: form.notes || null,
      stock: form.id ? undefined : Number(form.stock) || 0,
    };
    const res = await saveItem(payload);
    if (res.ok) {
      toast("success", editing ? "Saved." : "Item added.");
      setForm(EMPTY);
      router.refresh();
    } else {
      toast("error", res.error);
    }
    setSubmitting(false);
  };

  const startEdit = (i: InventoryView) =>
    setForm({
      id: i.id,
      name: i.name,
      unit: i.unit,
      lowStockThreshold: String(i.lowStockThreshold),
      supplier: i.supplier ?? "",
      notes: i.notes ?? "",
      stock: String(i.stock),
    });

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => {
    const r = await fn();
    if (r.ok) {
      toast("success", msg);
      router.refresh();
    } else {
      toast("error", r.error || "Failed");
    }
  };

  return (
    <div className="p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Inventory</h1>
          <p className="mt-1 text-sm text-espresso/60">
            {visible.length} item{visible.length === 1 ? "" : "s"}
            {lowCount > 0 && <span className="font-medium text-red-600"> · {lowCount} low on stock</span>}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-espresso/70">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
          Show archived
        </label>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-coffee/10 bg-cream/40 p-6">
          <h2 className="font-serif text-lg font-semibold text-espresso">
            {editing ? "Edit item" : "New item"}
          </h2>
          <input className={inputClass} placeholder="Name (e.g. Oat milk)" value={form.name} onChange={(e) => set("name", e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <input className={inputClass} placeholder="Unit (kg, L, pcs)" value={form.unit} onChange={(e) => set("unit", e.target.value)} />
            <input className={inputClass} inputMode="decimal" placeholder="Reorder at" value={form.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} />
          </div>
          {!editing && (
            <input className={inputClass} inputMode="decimal" placeholder="Starting stock" value={form.stock} onChange={(e) => set("stock", e.target.value)} />
          )}
          <input className={inputClass} placeholder="Supplier (optional)" value={form.supplier} onChange={(e) => set("supplier", e.target.value)} />
          <textarea className={inputClass} rows={2} placeholder="Notes (optional)" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={submitting} className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory shadow-soft hover:bg-coffee disabled:opacity-60">
              {submitting ? "Saving…" : editing ? "Save changes" : "Add item"}
            </button>
            {editing && (
              <button type="button" onClick={() => setForm(EMPTY)} className="rounded-full px-5 py-2.5 text-sm text-espresso/70 hover:bg-cream">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3 lg:col-span-2">
          {visible.length === 0 && (
            <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
              No items yet.
            </p>
          )}
          {visible.map((i) => (
            <div
              key={i.id}
              className={cn(
                "rounded-2xl border p-4",
                i.isArchived && "opacity-60",
                i.isLow ? "border-red-200 bg-red-50/50" : "border-coffee/10 bg-cream/40",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-medium text-espresso">
                    {i.name}
                    {i.isLow && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700">
                        <AlertTriangle size={10} /> Low
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-espresso/50">
                    {i.supplier ? `${i.supplier} · ` : ""}reorder at {i.lowStockThreshold} {i.unit}
                  </p>
                </div>
                <p className="shrink-0 font-serif text-xl text-espresso">
                  {i.stock} <span className="text-sm text-espresso/50">{i.unit}</span>
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-coffee/10 pt-3">
                <AdjustControl onAdjust={(d, r) => act(() => adjustStock(i.id, d, r), "Stock updated.")} />
                <div className="ml-auto flex items-center gap-1">
                  <button type="button" aria-label="Edit" onClick={() => startEdit(i)} className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso">
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={i.isArchived ? "Restore" : "Archive"}
                    onClick={() => act(() => setArchived(i.id, !i.isArchived), i.isArchived ? "Restored." : "Archived.")}
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso"
                  >
                    {i.isArchived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  </button>
                  <ConfirmButton
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-red-50 hover:text-red-600"
                    title={`Delete "${i.name}"?`}
                    message="This removes the item and its stock history."
                    confirmLabel="Delete"
                    onConfirm={() => act(() => deleteItem(i.id), "Deleted.")}
                  >
                    <Trash2 size={15} />
                  </ConfirmButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AdjustControl({ onAdjust }: { onAdjust: (delta: number, reason: string) => void }) {
  const [amt, setAmt] = useState("");
  const [reason, setReason] = useState("");
  return (
    <div className="flex items-center gap-1.5">
      <input
        className="h-8 w-20 rounded-full border border-coffee/20 bg-ivory px-3 text-sm focus:border-coffee focus:outline-none"
        inputMode="decimal"
        placeholder="±qty"
        value={amt}
        onChange={(e) => setAmt(e.target.value)}
      />
      <input
        className="h-8 w-28 rounded-full border border-coffee/20 bg-ivory px-3 text-sm focus:border-coffee focus:outline-none"
        placeholder="reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <button
        type="button"
        onClick={() => {
          const d = Number(amt);
          if (d) {
            onAdjust(d, reason);
            setAmt("");
            setReason("");
          }
        }}
        className="h-8 rounded-full bg-espresso px-3 text-xs font-medium text-ivory hover:bg-coffee"
      >
        Apply
      </button>
    </div>
  );
}
