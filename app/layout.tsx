import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { brand } from "@/lib/brand";
import { SiteAnnouncements } from "@/components/site/SiteAnnouncements";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${brand.name} — ${brand.tagline}`,
    template: `%s · ${brand.name}`,
  },
  description: brand.description,
  keywords: ["coffee shop", "cafe", "specialty coffee", brand.name, "Philippines"],
  openGraph: {
    title: `${brand.name} — ${brand.tagline}`,
    description: brand.description,
    type: "website",
    locale: "en_PH",
    siteName: brand.name,
  },
};

export const viewport: Viewport = {
  themeColor: "#F8F7F3",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body>
        {children}
        {/* Site-wide published announcements (client banner, dismissible). */}
        <SiteAnnouncements />
      </body>
    </html>
  );
}
