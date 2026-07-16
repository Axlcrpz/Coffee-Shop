"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useToast } from "./Toast";
import { setImageDisplay } from "@/app/admin/images/actions";
import { cn } from "@/lib/utils";

type Fit = "CONTAIN" | "COVER";

async function compress(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const url = URL.createObjectURL(file);
  const img = document.createElement("img");
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not read image"));
    img.src = url;
  });

  const MAX = 1600;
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

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Compression failed"))),
      "image/jpeg",
      0.82,
    ),
  );
  return { blob, width, height };
}

export function ImageUploader({
  value,
  onChange,
  showFit = false,
}: {
  value: string | null;
  onChange: (imageId: string | null) => void;
  /** Show fit (contain/cover) + focal-point controls for this image. */
  showFit?: boolean;
}) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [fit, setFit] = useState<Fit>("CONTAIN");
  const [focal, setFocal] = useState({ x: 0.5, y: 0.5 });

  // Load current display prefs for an existing image.
  useEffect(() => {
    if (!value || !showFit) return;
    let active = true;
    fetch(`/api/images/${value}/meta`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) {
          setFit(d.fit === "COVER" ? "COVER" : "CONTAIN");
          setFocal({ x: Number(d.focalX) || 0.5, y: Number(d.focalY) || 0.5 });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, showFit]);

  const persist = (next: { fit?: Fit; x?: number; y?: number }) => {
    if (!value) return;
    const nf = next.fit ?? fit;
    const nx = next.x ?? focal.x;
    const ny = next.y ?? focal.y;
    setImageDisplay({ imageId: value, fit: nf, focalX: nx, focalY: ny }).catch(() => {});
  };

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast("error", "Please choose an image file.");
      return;
    }
    setUploading(true);
    try {
      const { blob, width, height } = await compress(file);
      const fd = new FormData();
      fd.append("file", blob, "upload.jpg");
      fd.append("width", String(width));
      fd.append("height", String(height));
      const res = await fetch("/api/admin/images", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.id);
      setFit("CONTAIN");
      setFocal({ x: 0.5, y: 0.5 });
      toast("success", "Image uploaded.");
    } catch (error) {
      toast("error", error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  if (value) {
    return (
      <div>
        <div className="relative inline-block">
          <div className="h-40 w-40 overflow-hidden rounded-2xl border border-coffee/10 bg-cream/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/images/${value}`}
              alt="Preview"
              onClick={(e) => {
                if (!showFit || fit !== "COVER") return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
                setFocal({ x, y });
                persist({ x, y });
              }}
              className={cn(
                "h-full w-full",
                fit === "COVER" ? "cursor-crosshair object-cover" : "object-contain",
              )}
              style={
                fit === "COVER" ? { objectPosition: `${focal.x * 100}% ${focal.y * 100}%` } : undefined
              }
            />
            {showFit && fit === "COVER" && (
              <span
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ivory shadow ring-2 ring-espresso"
                style={{ left: `${focal.x * 100}%`, top: `${focal.y * 100}%` }}
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove image"
            className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-espresso text-ivory shadow-soft hover:bg-coffee"
          >
            <X size={14} />
          </button>
        </div>

        {showFit && (
          <div className="mt-3 max-w-xs">
            <div className="inline-flex overflow-hidden rounded-full border border-coffee/20 text-xs">
              {(["CONTAIN", "COVER"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFit(f);
                    persist({ fit: f });
                  }}
                  className={cn(
                    "px-3 py-1.5 transition-colors",
                    fit === f ? "bg-espresso text-ivory" : "text-espresso/60 hover:bg-cream",
                  )}
                >
                  {f === "CONTAIN" ? "Fit (no crop)" : "Fill"}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-espresso/40">
              {fit === "COVER"
                ? "Click the image to set the focus point."
                : "Whole image is shown — never cropped."}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={cn(
          "grid h-40 w-full max-w-sm cursor-pointer place-items-center rounded-2xl border-2 border-dashed text-center transition-colors",
          drag ? "border-coffee bg-cream" : "border-coffee/20 hover:border-coffee/40",
        )}
      >
        {uploading ? (
          <Loader2 className="animate-spin text-coffee" />
        ) : (
          <div className="text-espresso/60">
            <ImagePlus className="mx-auto mb-2 text-coffee" />
            <p className="text-sm">Drag &amp; drop or click to upload</p>
            <p className="text-xs text-espresso/40">JPG, PNG, WebP — auto-compressed</p>
          </div>
        )}
      </div>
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
    </>
  );
}
