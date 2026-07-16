"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2 } from "lucide-react";
import { submitProof } from "@/app/order/actions";
import { cn } from "@/lib/utils";

// Compress client-side to a small JPEG data URL (server decodes + stores it).
async function toDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = document.createElement("img");
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = url;
  });
  const MAX = 1400;
  let { width, height } = img;
  if (width > MAX || height > MAX) {
    const scale = Math.min(MAX / width, MAX / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(img, 0, 0, width, height);
  URL.revokeObjectURL(url);
  return canvas.toDataURL("image/jpeg", 0.8);
}

const inputClass =
  "w-full rounded-xl border border-coffee/20 bg-ivory px-4 py-3 text-espresso placeholder:text-espresso/40 focus:border-coffee focus:outline-none focus:ring-2 focus:ring-gold/40";

export function ProofUploader({ orderNumber }: { orderNumber: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await toDataUrl(file);
      const res = await submitProof({ orderNumber, dataUrl, referenceNote: reference });
      if (res.ok) router.refresh();
      else setError(res.error);
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <input
        className={inputClass}
        placeholder="Reference / sender number (optional)"
        value={reference}
        onChange={(e) => setReference(e.target.value)}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-ivory shadow-soft transition-colors",
          busy ? "bg-espresso/50" : "bg-espresso hover:bg-coffee",
        )}
      >
        {busy ? <Loader2 className="animate-spin" size={18} /> : <ImagePlus size={18} />}
        {busy ? "Uploading…" : "Upload payment proof"}
      </button>
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
