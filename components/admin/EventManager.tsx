"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Users } from "lucide-react";
import type { EventView } from "@/lib/events";
import { cn } from "@/lib/utils";
import { useToast } from "./Toast";
import { ConfirmButton } from "./ConfirmButton";
import { ImageUploader } from "./ImageUploader";
import {
  deleteEvent,
  saveEvent,
  togglePublish,
  type EventInput,
} from "@/app/admin/events/actions";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

type FormState = {
  id?: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
  capacity: string;
  imageId: string | null;
  isPublished: boolean;
};

const EMPTY: FormState = {
  id: undefined,
  title: "",
  description: "",
  startsAt: "",
  endsAt: "",
  location: "",
  capacity: "",
  imageId: null,
  isPublished: false,
};

export function EventManager({ initial }: { initial: EventView[] }) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const editing = Boolean(form.id);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const startEdit = (e: EventView) =>
    setForm({
      id: e.id,
      title: e.title,
      description: e.description,
      startsAt: toLocalInput(e.startsAt),
      endsAt: toLocalInput(e.endsAt),
      location: e.location ?? "",
      capacity: e.capacity != null ? String(e.capacity) : "",
      imageId: e.imageId,
      isPublished: e.isPublished,
    });

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.title.trim()) {
      toast("error", "Title is required.");
      return;
    }
    if (!form.startsAt) {
      toast("error", "Please set a start date and time.");
      return;
    }
    setSubmitting(true);
    const payload: EventInput = {
      id: form.id,
      title: form.title,
      description: form.description,
      startsAt: form.startsAt,
      endsAt: form.endsAt || null,
      location: form.location || null,
      capacity: form.capacity ? Number(form.capacity) : null,
      imageId: form.imageId,
      isPublished: form.isPublished,
    };
    const res = await saveEvent(payload);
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
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">Events</h1>
      <p className="mt-1 text-sm text-espresso/60">
        Workshops, acoustic nights, gatherings — shown on `/events` while published.
      </p>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-coffee/10 bg-cream/40 p-6">
          <h2 className="font-serif text-lg font-semibold text-espresso">
            {editing ? "Edit event" : "New event"}
          </h2>
          <ImageUploader value={form.imageId} onChange={(id) => set("imageId", id)} />
          <input
            className={inputClass}
            placeholder="Title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
          />
          <textarea
            className={inputClass}
            rows={3}
            placeholder="Description"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-espresso/70">
              Starts
              <input
                type="datetime-local"
                className={cn(inputClass, "mt-1")}
                value={form.startsAt}
                onChange={(e) => set("startsAt", e.target.value)}
              />
            </label>
            <label className="text-sm text-espresso/70">
              Ends (optional)
              <input
                type="datetime-local"
                className={cn(inputClass, "mt-1")}
                value={form.endsAt}
                onChange={(e) => set("endsAt", e.target.value)}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              className={inputClass}
              placeholder="Location"
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
            />
            <input
              className={inputClass}
              inputMode="numeric"
              placeholder="Capacity (blank = unlimited)"
              value={form.capacity}
              onChange={(e) => set("capacity", e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-espresso/70">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => set("isPublished", e.target.checked)}
            />
            Published
          </label>
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-ivory shadow-soft hover:bg-coffee disabled:opacity-60"
            >
              {submitting ? "Saving…" : editing ? "Save changes" : "Create event"}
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
              No events yet.
            </p>
          )}
          {initial.map((e) => (
            <div key={e.id} className="rounded-2xl border border-coffee/10 bg-cream/40 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span
                    className={cn(
                      "text-[11px] font-medium uppercase tracking-wider",
                      e.isPublished ? "text-green-700" : "text-espresso/40",
                    )}
                  >
                    {e.isPublished ? "Published" : "Draft"}
                  </span>
                  <p className="mt-0.5 font-medium text-espresso">{e.title}</p>
                  <p className="text-xs text-espresso/50">
                    {e.startsAtLabel}
                    {e.location ? ` · ${e.location}` : ""}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-espresso/60">
                    <Users size={12} /> {e.rsvpCount} RSVP&apos;d
                    {e.capacity != null ? ` / ${e.capacity}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label="Edit"
                    onClick={() => startEdit(e)}
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-cream hover:text-espresso"
                  >
                    <Pencil size={15} />
                  </button>
                  <ConfirmButton
                    className="grid h-8 w-8 place-items-center rounded-full text-espresso/60 hover:bg-red-50 hover:text-red-600"
                    title={`Delete "${e.title}"?`}
                    message="This removes the event and all its RSVPs."
                    confirmLabel="Delete"
                    onConfirm={() => act(() => deleteEvent(e.id), "Deleted.")}
                  >
                    <Trash2 size={15} />
                  </ConfirmButton>
                </div>
              </div>
              <button
                type="button"
                onClick={() => act(() => togglePublish(e.id, !e.isPublished), e.isPublished ? "Unpublished." : "Published.")}
                className="mt-3 rounded-full border border-coffee/20 px-3 py-1 text-xs text-espresso/70 hover:bg-cream"
              >
                {e.isPublished ? "Unpublish" : "Publish"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
