"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  Coffee,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  QrCode,
  ScrollText,
  Ticket,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Role = "BARISTA" | "CASHIER" | "MANAGER" | "OWNER";
type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean; minRole?: Role };

const RANK: Record<Role, number> = { BARISTA: 1, CASHIER: 2, MANAGER: 3, OWNER: 4 };

export const adminLinks: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, minRole: "MANAGER" },
  { href: "/admin/menu", label: "Menu", icon: Coffee, minRole: "MANAGER" },
  { href: "/admin/inventory", label: "Inventory", icon: Package, minRole: "MANAGER" },
  { href: "/admin/content", label: "Content", icon: FileText, minRole: "MANAGER" },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, minRole: "MANAGER" },
  { href: "/admin/reservations", label: "Reservations", icon: CalendarDays },
  { href: "/admin/deliveries", label: "Deliveries", icon: Truck },
  { href: "/admin/qr", label: "Table QR", icon: QrCode, minRole: "MANAGER" },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, minRole: "MANAGER" },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare, minRole: "MANAGER" },
  { href: "/admin/events", label: "Events", icon: Ticket, minRole: "MANAGER" },
  { href: "/admin/reports", label: "Reports", icon: FileSpreadsheet, minRole: "MANAGER" },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText, minRole: "OWNER" },
];

const comingSoon: { label: string; icon: LucideIcon }[] = [
  { label: "Gallery", icon: ImageIcon },
];

export function AdminNav({
  role,
  variant = "sidebar",
}: {
  role: string;
  variant?: "sidebar" | "bar";
}) {
  const pathname = usePathname();
  const rank = RANK[(role as Role)] ?? 0;
  const visible = adminLinks.filter((l) => !l.minRole || rank >= RANK[l.minRole]);
  const isActive = (l: NavItem) => (l.exact ? pathname === l.href : pathname.startsWith(l.href));

  if (variant === "bar") {
    return (
      <nav className="flex gap-1 overflow-x-auto">
        {visible.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm transition-colors",
              isActive(l) ? "bg-espresso text-ivory" : "text-espresso/70 hover:bg-cream",
            )}
          >
            <l.icon size={16} />
            {l.label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="space-y-1">
      {visible.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
            isActive(l) ? "bg-espresso text-ivory" : "text-espresso/70 hover:bg-cream",
          )}
        >
          <l.icon size={18} />
          {l.label}
        </Link>
      ))}
      <p className="px-3 pb-1 pt-4 text-[11px] uppercase tracking-wider text-espresso/30">
        Coming soon
      </p>
      {comingSoon.map((s) => (
        <span
          key={s.label}
          className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-espresso/30"
        >
          <s.icon size={18} />
          {s.label}
        </span>
      ))}
    </nav>
  );
}
