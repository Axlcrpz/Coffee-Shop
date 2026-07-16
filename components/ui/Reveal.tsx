"use client";

import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

const easing = [0.22, 1, 0.36, 1] as const;

/**
 * Scroll-triggered entrance. Fades and rises into view once, with an optional
 * stagger delay. Honors prefers-reduced-motion globally via CSS (globals.css),
 * which collapses the transition to near-zero.
 */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const variants: Variants = {
    hidden: { opacity: 0, y },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, delay, ease: easing },
    },
  };

  return (
    <motion.div
      className={cn(className)}
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
    >
      {children}
    </motion.div>
  );
}
