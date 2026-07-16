"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, User, X } from "lucide-react";
import { navLinks } from "@/lib/brand";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled
          ? "border-b border-coffee/10 bg-ivory/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <nav className="container flex h-20 items-center justify-between">
        <Link
          href="#top"
          className="font-serif text-xl font-semibold tracking-tightest text-espresso"
          onClick={() => setOpen(false)}
        >
          BREW<span className="text-coffee">from</span>HOME
        </Link>

        <ul className="hidden items-center gap-10 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-sm text-espresso/70 transition-colors hover:text-espresso"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-sm text-espresso/70 transition-colors hover:text-espresso"
          >
            <User size={16} /> Account
          </Link>
          <Button href="/order" size="md">
            Order now
          </Button>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          className="text-espresso md:hidden"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-coffee/10 bg-ivory/95 backdrop-blur-xl md:hidden">
          <ul className="container flex flex-col gap-1 py-4">
            {navLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-3 text-base text-espresso/80 transition-colors hover:bg-cream hover:text-espresso"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/account"
                onClick={() => setOpen(false)}
                className="block rounded-xl px-3 py-3 text-base text-espresso/80 transition-colors hover:bg-cream hover:text-espresso"
              >
                Account
              </Link>
            </li>
            <li className="px-3 pb-2 pt-3">
              <Button href="/order" className="w-full" onClick={() => setOpen(false)}>
                Order now
              </Button>
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}
