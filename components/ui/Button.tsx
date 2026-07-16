import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "ghost" | "outline";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-espresso text-ivory shadow-soft hover:bg-coffee hover:shadow-lift hover:-translate-y-0.5",
  outline:
    "border border-coffee/30 text-espresso hover:border-coffee hover:bg-cream",
  ghost: "text-espresso hover:bg-cream",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-base",
};

export type ButtonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
  /** When provided, renders a Next.js Link instead of a <button>. */
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  target?: string;
  rel?: string;
};

/**
 * One button to rule them all. Renders a `<Link>` when `href` is set, otherwise
 * a native `<button>`. Kept deliberately small — extend props as real needs
 * appear rather than forwarding the entire DOM surface.
 */
export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  href,
  onClick,
  type,
  target,
  rel,
}: ButtonProps) {
  const classes = cn(base, variants[variant], sizes[size], className);

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        onClick={onClick}
        target={target}
        rel={rel}
      >
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} onClick={onClick} type={type ?? "button"}>
      {children}
    </button>
  );
}
