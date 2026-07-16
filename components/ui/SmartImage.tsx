import { cn } from "@/lib/utils";

type Fit = "contain" | "cover";

/**
 * Responsive image that adapts to any aspect ratio.
 *
 * - `contain` (default) never crops — the whole image is shown, letterboxed on
 *   a soft brand background. This is what product/gallery imagery should use so
 *   customers always see the full product.
 * - `cover` fills the box (may crop) — for decorative/hero areas only, with an
 *   optional focal point so the important part stays in frame.
 *
 * Images are served from the DB blob endpoint (`/api/images/[id]`), so we use a
 * native <img> with lazy loading + async decoding rather than next/image (which
 * would need a custom loader for dynamic blobs).
 */
export function SmartImage({
  src,
  alt,
  className,
  fit = "contain",
  focal,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fit?: Fit;
  focal?: { x: number; y: number } | null;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-cream/50", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn("h-full w-full", fit === "cover" ? "object-cover" : "object-contain")}
        style={
          fit === "cover" && focal
            ? { objectPosition: `${focal.x * 100}% ${focal.y * 100}%` }
            : undefined
        }
      />
    </div>
  );
}
