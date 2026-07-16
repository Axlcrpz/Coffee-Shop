import { prisma } from "@/lib/prisma";
import { brand } from "@/lib/brand";

export type SiteContent = {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  phone: string;
  email: string;
  address: string; // newline-separated lines
  mapsUrl: string;
  hours: { day: string; time: string }[];
};

// Defaults come from lib/brand.ts so the site works before anything is saved.
export const CONTENT_DEFAULTS: SiteContent = {
  heroEyebrow: "Soft opening · Now brewing",
  heroTitle: brand.tagline,
  heroSubtitle: brand.description,
  aboutHeading: "The feeling of home, in every cup.",
  aboutBody:
    "BREWfromHOME began as a simple idea — a place that feels less like a café and more like walking into a friend's living room. Step inside and the world slows down a little.",
  phone: brand.contact.phone,
  email: brand.contact.email,
  address: brand.location.addressLines.join("\n"),
  mapsUrl: brand.location.mapsUrl,
  hours: brand.hours.map((h) => ({ day: h.day, time: h.time })),
};

// SiteContent string field → Setting key. (Hours is stored separately as JSON.)
export const CONTENT_KEYS = {
  heroEyebrow: "hero.eyebrow",
  heroTitle: "hero.title",
  heroSubtitle: "hero.subtitle",
  aboutHeading: "about.heading",
  aboutBody: "about.body",
  phone: "contact.phone",
  email: "contact.email",
  address: "contact.address",
  mapsUrl: "contact.mapsUrl",
} as const;

export const HOURS_KEY = "contact.hours";

export async function getSiteContent(): Promise<SiteContent> {
  try {
    const rows = await prisma.setting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    const get = (field: keyof typeof CONTENT_KEYS) =>
      map.get(CONTENT_KEYS[field]) ?? CONTENT_DEFAULTS[field];

    let hours = CONTENT_DEFAULTS.hours;
    const hoursRaw = map.get(HOURS_KEY);
    if (hoursRaw) {
      try {
        const parsed = JSON.parse(hoursRaw);
        if (Array.isArray(parsed)) {
          hours = parsed.filter(
            (h) => h && typeof h.day === "string" && typeof h.time === "string",
          );
        }
      } catch {
        /* keep defaults */
      }
    }

    return {
      heroEyebrow: get("heroEyebrow"),
      heroTitle: get("heroTitle"),
      heroSubtitle: get("heroSubtitle"),
      aboutHeading: get("aboutHeading"),
      aboutBody: get("aboutBody"),
      phone: get("phone"),
      email: get("email"),
      address: get("address"),
      mapsUrl: get("mapsUrl"),
      hours,
    };
  } catch (error) {
    console.warn(
      "[site-content] DB unavailable — using defaults.",
      error instanceof Error ? error.message : error,
    );
    return CONTENT_DEFAULTS;
  }
}
