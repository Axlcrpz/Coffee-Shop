import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={cn(n <= rating ? "fill-gold text-gold" : "fill-transparent text-coffee/25")}
        />
      ))}
    </span>
  );
}
