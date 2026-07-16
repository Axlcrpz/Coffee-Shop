/**
 * Single source of truth for BREWfromHOME's identity and contact details.
 *
 * Everything a non-technical owner would want to change lives here for now.
 * When the CMS / admin platform lands (see ROADMAP.md, Phase 4), these values
 * move behind an API and this file becomes the typed fallback.
 */

export const brand = {
  name: "BREWfromHOME",
  shortName: "BfH",
  tagline: "Your favorite coffee corner away from home.",
  description:
    "A cozy neighborhood coffee corner where every cup is brewed slow, served warm, and made to feel like home.",
  // Placeholder details — replace with the real store info.
  location: {
    label: "Visit us",
    addressLines: ["BREWfromHOME", "6 Aurora Avenue Aurora Subd, Angono, Philippines, 1930"],
    mapsUrl: "https://maps.google.com/?q=BREWfromHOME",
  },
  hours: [
    { day: "Monday – Friday", time: "9:00 AM – 10:00 PM" },
    { day: "Saturday – Sunday", time: "8:00 AM – 11:00 PM" },
  ],
  contact: {
    phone: "+63 952 465 8257",
    email: "hello@brewfromhome.coffee",
  },
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/_brewfromhome?igsh=MXVldnkwaDNnZmU2NA==" },
    { label: "Facebook", href: "https://www.facebook.com/share/1BvHkJXPBa/?mibextid=wwXIfr" },
  ],
  currency: "₱",
} as const;

export type NavLink = { label: string; href: string };

export const navLinks: NavLink[] = [
  { label: "Story", href: "#story" },
  { label: "Menu", href: "#menu" },
  { label: "Rewards", href: "#rewards" },
  { label: "Visit", href: "#visit" },
];
