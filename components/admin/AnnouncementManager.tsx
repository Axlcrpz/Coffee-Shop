"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import type { AnnouncementType } from "@prisma/client";
import type { AnnouncementView } from "@/lib/announcements";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";
import {
  deleteAnnouncement,
  saveAnnouncement,
  togglePublish,
  type AnnouncementInput,
} from "@/app/admin/announcements/actions";
import { cn } from "@/lib/utils";

const TYPES: AnnouncementType[] = ["GENERAL", "PROMO", "NEW_MENU", "CLOSURE", "EVENT", "HOLIDAY"];
const typeLabel: Record<string, string> = {
  GENERAL: "General",
  PROMO: "Promo",
  NEW_MENU: "New menu",
  CLOSURE: "Closure",
  EVENT: "Event",
  HOLIDAY: "Holiday",
};

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

type FormState = {
  id?: string;
  title: string;
  body: string;
  type: AnnouncementType;
  isPublished: boolean;
  publishAt: string;
  expiresAt: string;
};

const EMPTY: FormState = {
  id: undefined,
  title: "",
  body: "",
  type: "GENERAL",
  // Default to published — the owner's mental model is "I wrote it, show it."
  // They can still uncheck to save a draft.
  isPublished: true,
  publishAt: "",
  expiresAt: "",
};

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function AnnouncementManager({ initial }: { initial: AnnouncementView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const editing = Boolean(form.id);

  const startEdit = (a: AnnouncementView) =>
    setForm({
      id: a.id,
      title: a.title,
      body: a.body,
      type: a.type as AnnouncementType,
      isPublished: a.isPublished,
      publishAt: toLocalInput(a.publishAt),
      expiresAt: toLocalInput(a.expiresAt),
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.body.trim()) {
      toast("error", "Title and message are required.");
      return;
    }
    setSubmitting(true);
    const payload: AnnouncementInput = {
      id: form.id,
      title: form.title,
      body: form.body,
      type: form.type,
      isPublished: form.isPublished,
      publishAt: form.publishAt || null,
      expiresAt: form.expiresAt || null,
    };
    const res = await saveAnnouncement(payload);
    if (res.ok) {
      toast("success", editing ? "Saved." : "Created.");
      setForm(EMPTY);
      router.refresh();
    } else {
      toast("error", res.error);
    }
    setSubmitting(false);
  };

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) => {
    const res = await fn();
    if (res.ok) {
      toast("success", msg);
      router.refresh();
    } else {
      toast("error", res.error || "Failed");
    }
  };

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">
        Announcements
      </h1>
      <p className="mt-1 text-sm text-espresso/60">
        Promos, closures, events — shown on the public site while published and in-window.
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-coffee/10 bg-cream/40 p-6">
          <h2 className="font-serif text-lg font-semibold text-espresso">
            {editing ? "Edit announcement" : "New announcement"}
          </h2>
          <input
            className={inputClass}
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <textarea
            className={inputClass}
            rows={3}
            placeholder="Message"
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-espresso/70">
              Type
              <select
                className={cn(inputClass, "mt-1")}
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as AnnouncementType }))}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {typeLabel[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-end gap-2 text-sm text-espresso/70">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
              />
              Published
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-espresso/70">
              Show from (optional)
              <input
                type="datetime-local"
                className={cn(inputClass, "mt-1")}
                value={form.publishAt}
                onChange={(e) => setForm((f) => ({ ...f, publishAt: e.target.value }))}
              />
            </label>
            <label className="text-sm text-espresso/70">
              Until (optional)
              <input
                type="datetime-local"
                className={cn(inputClass, "mt-1")}
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
              />
            </label>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory shadow-soft hover:bg-coffee disabled:opacity-60"
            >
              {submitting ? "Saving…" : editing ? "Save changes" : "Create"}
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
          {initial.length === 0 && (
            <p className="rounded-2xl border border-dashed border-coffee/15 p-10 text-center text-espresso/50">
              No announcements yet.
            </p>
          )}
          {initial.map((a) => (
            <div key={a.id} className="rounded-2xl border border-coffee/10 bg-cream/40 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-gold/30 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-coffee">
                      {typeLabel[a.type] ?? a.type}
                    </span>
                    <span
                      className={cn(
                        "text-[11px] font-medium uppercase tracking-wider",
                        a.isPublished ? "text-green-700" : "text-espresso/40",
                      )}
                    >
                      {a.isPublished ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-espresso">{a.title}</p>
                  <p className="text-sm text-espresso/70">{a.body}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label="Edit"
                    onClick={() => startEdit(a)}
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso"
                  >
                    <Pencil size={15} />
                  </button>
                  <ConfirmButton
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-red-50 hover:text-red-600"
                    title={`Delete "${a.title}"?`}
                    confirmLabel="Delete"
                    onConfirm={() => act(() => deleteAnnouncement(a.id), "Deleted.")}
                  >
                    <Trash2 size={15} />
                  </ConfirmButton>
                </div>
              </div>
              <button
                type="button"
                onClick={() => act(() => togglePublish(a.id, !a.isPublished), a.isPublished ? "Unpublished." : "Published.")}
                className="mt-3 rounded-full border border-coffee/20 px-3 py-1 text-xs text-espresso/70 hover:bg-cream"
              >
                {a.isPublished ? "Unpublish" : "Publish"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
