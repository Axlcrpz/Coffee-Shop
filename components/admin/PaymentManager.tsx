"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { PaymentChannel, PaymentMethodKind } from "@prisma/client";
import type { AdminPaymentMethod, ReviewPayment } from "@/lib/payments";
import {
  deletePaymentMethod,
  savePaymentMethod,
  verifyPayment,
  type PaymentMethodInput,
} from "@/app/admin/payments/actions";
import { brand } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";
import { ImageUploader } from "./ImageUploader";

const KINDS: PaymentMethodKind[] = ["GCASH", "MAYA", "BANK", "CASH", "OTHER"];
const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

const EMPTY: PaymentMethodInput = {
  name: "",
  kind: "GCASH",
  channel: "ONLINE",
  accountName: null,
  accountNumber: null,
  instructions: null,
  qrImageId: null,
  isActive: true,
  priority: 0,
};

const statusStyle: Record<string, string> = {
  PENDING: "bg-espresso/10 text-espresso/60",
  SUBMITTED: "bg-gold/30 text-coffee",
  VERIFIED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

export function PaymentManager({
  role,
  methods,
  payments,
}: {
  role: string;
  methods: AdminPaymentMethod[];
  payments: ReviewPayment[];
}) {
  const router = useRouter();
  const toast = useToast();
  const isOwner = role === "OWNER";
  const [form, setForm] = useState<PaymentMethodInput>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const editing = Boolean(form.id);

  const review = async (id: string, approve: boolean) => {
    const res = await verifyPayment(id, approve, notes[id] ?? "");
    if (res.ok) {
      toast("success", approve ? "Payment verified." : "Payment rejected.");
      router.refresh();
    } else {
      toast("error", res.error);
    }
  };

  const saveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast("error", "Name is required.");
      return;
    }
    setBusy(true);
    const res = await savePaymentMethod(form);
    if (res.ok) {
      toast("success", editing ? "Saved." : "Created.");
      setForm(EMPTY);
      router.refresh();
    } else {
      toast("error", res.error);
    }
    setBusy(false);
  };

  const removeMethod = async (id: string) => {
    const res = await deletePaymentMethod(id);
    if (res.ok) {
      toast("success", "Deleted.");
      router.refresh();
    } else {
      toast("error", res.error);
    }
  };

  return (
    <div className="space-y-12 p-6 sm:p-10">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Payments</h1>
        <p className="mt-1 text-sm text-espresso/60">
          Verify online payments manually. {isOwner ? "Manage the methods customers can use." : ""}
        </p>
      </div>

      {/* ── Verification ─────────────────────────────────────────────── */}
      <section>
        <h2 className="font-serif text-xl font-semibold text-espresso">Payments to review</h2>
        <div className="mt-4 space-y-3">
          {payments.length === 0 && (
            <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
              No online payments yet.
            </p>
          )}
          {payments.map((p) => (
            <div key={p.id} className="rounded-2xl border border-coffee/10 bg-cream/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider",
                        statusStyle[p.status],
                      )}
                    >
                      {p.status}
                    </span>
                    <span className="font-medium text-espresso">Order {p.orderNumber}</span>
                  </div>
                  <p className="mt-1 text-sm text-espresso/70">
                    {p.customerName} · {p.methodName} · {brand.currency}
                    {p.amount}
                  </p>
                  {p.referenceNote && (
                    <p className="text-xs text-espresso/50">Ref: {p.referenceNote}</p>
                  )}
                </div>
                {p.proofImageUrl && (
                  <a href={p.proofImageUrl} target="_blank" rel="noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.proofImageUrl}
                      alt="Payment proof"
                      className="h-20 w-20 rounded-xl border border-coffee/10 bg-ivory object-contain"
                    />
                  </a>
                )}
              </div>
              {p.status !== "VERIFIED" && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    className={cn(inputClass, "max-w-xs flex-1")}
                    placeholder="Note (optional)"
                    value={notes[p.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [p.id]: e.target.value }))}
                  />
                  <button
                    type="button"
                    onClick={() => review(p.id, true)}
                    className="inline-flex items-center gap-1 rounded-full bg-espresso px-4 py-2 text-sm font-medium text-ivory hover:bg-coffee"
                  >
                    <Check size={14} /> Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => review(p.id, false)}
                    className="inline-flex items-center gap-1 rounded-full border border-coffee/20 px-4 py-2 text-sm text-espresso/70 hover:bg-red-50 hover:text-red-600"
                  >
                    <X size={14} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── Methods (Owner only) ─────────────────────────────────────── */}
      {isOwner ? (
        <section className="grid gap-8 lg:grid-cols-2">
          <form
            onSubmit={saveMethod}
            className="space-y-4 rounded-2xl border border-coffee/10 bg-cream/40 p-6"
          >
            <h2 className="font-serif text-lg font-semibold text-espresso">
              {editing ? "Edit method" : "New payment method"}
            </h2>
            <input
              className={inputClass}
              placeholder="Name (e.g. GCash)"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                className={inputClass}
                value={form.kind}
                onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as PaymentMethodKind }))}
              >
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <select
                className={inputClass}
                value={form.channel}
                onChange={(e) =>
                  setForm((f) => ({ ...f, channel: e.target.value as PaymentChannel }))
                }
              >
                <option value="ONLINE">Pay online (needs proof)</option>
                <option value="STORE">Pay at store (cash)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                className={inputClass}
                placeholder="Account name"
                value={form.accountName ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, accountName: e.target.value }))}
              />
              <input
                className={inputClass}
                placeholder="Account number"
                value={form.accountNumber ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
              />
            </div>
            <textarea
              className={inputClass}
              rows={2}
              placeholder="Instructions shown to the customer"
              value={form.instructions ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
            />
            <div>
              <span className="mb-1 block text-xs text-espresso/50">QR image (optional)</span>
              <ImageUploader
                value={form.qrImageId}
                onChange={(id) => setForm((f) => ({ ...f, qrImageId: id }))}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-espresso/70">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                Active
              </label>
              <label className="flex items-center gap-1.5">
                Priority
                <input
                  type="number"
                  className={cn(inputClass, "w-20 py-1.5")}
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: Number(e.target.value) || 0 }))}
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory hover:bg-coffee disabled:opacity-60"
              >
                {busy ? "Saving…" : editing ? "Save changes" : "Create"}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={() => setForm(EMPTY)}
                  className="rounded-full px-5 py-2.5 text-sm text-espresso/70 hover:bg-cream"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3">
            {methods.length === 0 && (
              <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
                No payment methods yet.
              </p>
            )}
            {methods.map((m) => (
              <div key={m.id} className="rounded-2xl border border-coffee/10 bg-cream/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-espresso">
                      {m.name}
                      <span className="ml-2 text-xs text-espresso/50">
                        {m.channel === "ONLINE" ? "online" : "in store"}
                      </span>
                      {!m.isActive && (
                        <span className="ml-2 text-xs text-red-500">inactive</span>
                      )}
                    </p>
                    {m.accountNumber && (
                      <p className="text-sm text-espresso/60">{m.accountNumber}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label="Edit"
                      onClick={() =>
                        setForm({
                          id: m.id,
                          name: m.name,
                          kind: m.kind,
                          channel: m.channel,
                          accountName: m.accountName,
                          accountNumber: m.accountNumber,
                          instructions: m.instructions,
                          qrImageId: m.qrImageId,
                          isActive: m.isActive,
                          priority: m.priority,
                        })
                      }
                      className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso"
                    >
                      <Pencil size={15} />
                    </button>
                    <ConfirmButton
                      className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-red-50 hover:text-red-600"
                      title={`Delete "${m.name}"?`}
                      confirmLabel="Delete"
                      onConfirm={() => removeMethod(m.id)}
                    >
                      <Trash2 size={15} />
                    </ConfirmButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <p className="text-sm text-espresso/50">
          Only the Owner can add or edit payment methods.
        </p>
      )}
    </div>
  );
}
