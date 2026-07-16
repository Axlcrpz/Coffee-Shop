import type { Config } from "tailwindcss";

/**
 * BREWfromHOME design tokens.
 * The palette is lifted directly from the brand brief and the physical
 * store's warm, Japandi-influenced interior: ivory surfaces, beige accents,
 * espresso text, and a warm ambient gold glow.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1.25rem", lg: "2rem" },
      screens: { "2xl": "1200px" },
    },
    extend: {
      colors: {
        ivory: "#F8F7F3",
        cream: "#F4EDE4",
        beige: "#DCCBB5",
        stone: "#C9B79C",
        coffee: "#6F4E37",
        espresso: "#4B3621",
        gold: "#E7C99B",
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        tightest: "-0.04em",
        widestplus: "0.28em",
      },
      boxShadow: {
        soft: "0 2px 8px rgba(75, 54, 33, 0.04), 0 12px 32px rgba(75, 54, 33, 0.06)",
        lift: "0 8px 24px rgba(75, 54, 33, 0.08), 0 24px 64px rgba(75, 54, 33, 0.10)",
        glow: "0 0 60px rgba(231, 201, 155, 0.35)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both",
        float: "float 7s ease-in-out infinite",
        shimmer: "shimmer 6s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
