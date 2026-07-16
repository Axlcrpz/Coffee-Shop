"use client";

import { motion, type Variants } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { brand } from "@/lib/brand";

const easing = [0.22, 1, 0.36, 1] as const;

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.85, ease: easing } },
};

export function Hero({
  eyebrow = "Soft opening · Now brewing",
  title = brand.tagline,
  subtitle = brand.description,
  openToday = brand.hours[0]?.time ?? "",
  location = brand.location.addressLines.join(" · "),
}: {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  openToday?: string;
  location?: string;
}) {
  return (
    <section
      id="top"
      className="ambient-canvas relative flex min-h-screen items-center overflow-hidden pt-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute right-[6%] top-1/4 h-80 w-80 rounded-full bg-gold/40 blur-3xl animate-float"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-20 bottom-10 h-72 w-72 rounded-full bg-beige/40 blur-3xl"
      />

      <div className="container relative">
        <motion.div
          variants={container}
          initial="hidden"
          animate="visible"
          className="max-w-3xl"
        >
          <motion.p variants={item} className="eyebrow">
            {eyebrow}
          </motion.p>

          <motion.h1
            variants={item}
            className="mt-5 text-balance text-5xl font-semibold leading-[1.04] tracking-tightest text-espresso sm:text-6xl lg:text-7xl"
          >
            {title}
          </motion.h1>

          <motion.p
            variants={item}
            className="mt-6 max-w-xl text-lg leading-relaxed text-espresso/70"
          >
            {subtitle}
          </motion.p>

          <motion.div variants={item} className="mt-9 flex flex-wrap items-center gap-4">
            <Button href="/order" size="lg">
              Order now
            </Button>
            <Button href="/reserve" variant="outline" size="lg">
              Reserve a table
            </Button>
          </motion.div>

          <motion.div
            variants={item}
            className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-espresso/60"
          >
            {openToday && (
              <span className="inline-flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coffee/40" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-coffee" />
                </span>
                Open today · {openToday}
              </span>
            )}
            {location && <span>{location}</span>}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
