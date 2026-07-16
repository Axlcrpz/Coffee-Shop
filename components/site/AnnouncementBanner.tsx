"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { PublicAnnouncement } from "@/lib/announcements";

const STORAGE_KEY = "bfh.dismissedAnnouncements";

export function AnnouncementBanner({ announcements }: { announcements: PublicAnnouncement[] }) {
  const [dismissed, setDismissed] = useState<string[]>([]);

  useEffect(() => {
    try {
      setDismissed(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
    } catch {
      /* ignore */
    }
  }, []);

  const visible = announcements.filter((a) => !dismissed.includes(a.id));
  if (visible.length === 0) return null;

  const a = visible[0];
  const dismiss = () => {
    const next = [...dismissed, a.id];
    setDismissed(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] bg-espresso text-ivory">
      <div className="container flex items-center gap-3 px-4 py-3">
        <p className="flex-1 text-sm">
          <span className="font-medium">{a.title}</span>
          <span className="text-ivory/70"> — {a.body}</span>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 text-ivory/70 transition-colors hover:text-ivory"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
