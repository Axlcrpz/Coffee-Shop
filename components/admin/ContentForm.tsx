"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { SiteContent } from "@/lib/site-content";
import { updateContent } from "@/app/admin/content/actions";
import { useToast } from "./Toast";

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-2.5 text-sm text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function ContentForm({ initial }: { initial: SiteContent }) {
  const router = useRouter();
  const toast = useToast();
  const [c, setC] = useState<SiteContent>(initial);
  const [submitting, setSubmitting] = useState(false);

  const set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) =>
    setC((prev) => ({ ...prev, [key]: value }));

  const setHour = (i: number, field: "day" | "time", value: string) =>
    setC((prev) => ({
      ...prev,
      hours: prev.hours.map((h, idx) => (idx === i ? { ...h, [field]: value } : h)),
    }));
  const addHour = () => setC((prev) => ({ ...prev, hours: [...prev.hours, { day: "", time: "" }] }));
  const removeHour = (i: number) =>
    setC((prev) => ({ ...prev, hours: prev.hours.filter((_, idx) => idx !== i) }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!c.heroTitle.trim()) {
      toast("error", "Hero title can't be empty.");
      return;
    }
    setSubmitting(true);
    const res = await updateContent(c);
    if (res.ok) {
      toast("success", "Saved — the public site is updated.");
      router.refresh();
    } else {
      toast("error", res.error);
    }
    setSubmitting(false);
  };

  return (
    <div className="p-6 sm:p-10">
      <h1 className="font-serif text-3xl font-semibold tracking-tightest text-espresso">
        Website content
      </h1>
      <p className="mt-1 text-sm text-espresso/60">
        Edit the public site&apos;s text and contact details — changes go live immediately.
      </p>

      <form onSubmit={submit} className="mt-8 max-w-3xl space-y-8">
        <Section title="Hero">
          <Field label="Eyebrow">
            <input className={inputClass} value={c.heroEyebrow} onChange={(e) => set("heroEyebrow", e.target.value)} />
          </Field>
          <Field label="Title">
            <input className={inputClass} value={c.heroTitle} onChange={(e) => set("heroTitle", e.target.value)} />
          </Field>
          <Field label="Subtitle">
            <textarea className={inputClass} rows={2} value={c.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} />
          </Field>
        </Section>

        <Section title="About / story">
          <Field label="Heading">
            <input className={inputClass} value={c.aboutHeading} onChange={(e) => set("aboutHeading", e.target.value)} />
          </Field>
          <Field label="Body">
            <textarea className={inputClass} rows={3} value={c.aboutBody} onChange={(e) => set("aboutBody", e.target.value)} />
          </Field>
        </Section>

        <Section title="Contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone">
              <input className={inputClass} value={c.phone} onChange={(e) => set("phone", e.target.value)} />
            </Field>
            <Field label="Email">
              <input className={inputClass} value={c.email} onChange={(e) => set("email", e.target.value)} />
            </Field>
          </div>
          <Field label="Address (one line per row)">
            <textarea className={inputClass} rows={2} value={c.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <Field label="Google Maps URL">
            <input className={inputClass} value={c.mapsUrl} onChange={(e) => set("mapsUrl", e.target.value)} />
          </Field>
        </Section>

        <Section title="Opening hours">
          <div className="space-y-2">
            {c.hours.map((h, i) => (
              <div key={i} className="flex gap-2">
                <input
                  className={inputClass}
                  placeholder="Mon – Fri"
                  value={h.day}
                  onChange={(e) => setHour(i, "day", e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="9:00 AM – 10:00 PM"
                  value={h.time}
                  onChange={(e) => setHour(i, "time", e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeHour(i)}
                  aria-label="Remove row"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-espresso/50 hover:bg-cream hover:text-espresso"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addHour}
              className="inline-flex items-center gap-1.5 text-sm text-coffee hover:underline"
            >
              <Plus size={15} /> Add row
            </button>
          </div>
        </Section>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-espresso px-8 py-3 text-sm font-medium text-ivory shadow-soft transition-all hover:bg-coffee hover:shadow-lift disabled:opacity-60"
        >
          {submitting ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-coffee/10 bg-cream/40 p-6">
      <h2 className="mb-4 font-serif text-lg font-semibold text-espresso">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-espresso">{label}</span>
      {children}
    </div>
  );
}
