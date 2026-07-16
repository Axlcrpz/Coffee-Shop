import Link from "next/link";
import { brand, navLinks } from "@/lib/brand";

export function Footer({
  phone = brand.contact.phone,
  email = brand.contact.email,
  addressLines = [...brand.location.addressLines],
}: {
  phone?: string;
  email?: string;
  addressLines?: string[];
}) {
  return (
    <footer className="border-t border-coffee/10 bg-cream">
      <div className="container grid gap-12 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-serif text-2xl font-semibold tracking-tightest text-espresso">
            BREW<span className="text-coffee">from</span>HOME
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-espresso/70">
            {brand.description}
          </p>
        </div>

        <div>
          <p className="eyebrow mb-4">Explore</p>
          <ul className="space-y-3">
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
        </div>

        <div>
          <p className="eyebrow mb-4">Visit & connect</p>
          <ul className="space-y-3 text-sm text-espresso/70">
            {addressLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
            <li>
              <a href={`tel:${phone}`} className="hover:text-espresso">
                {phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${email}`} className="hover:text-espresso">
                {email}
              </a>
            </li>
          </ul>
          <div className="mt-5 flex gap-4">
            {brand.socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-espresso/60 transition-colors hover:text-espresso"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-coffee/10">
        <div className="container flex flex-col items-center justify-between gap-2 py-6 text-xs text-espresso/50 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {brand.name}. Brewed with care.
          </p>
          <p>Your favorite coffee corner away from home.</p>
        </div>
      </div>
    </footer>
  );
}
