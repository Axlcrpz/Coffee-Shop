# BREWfromHOME — Platform Roadmap

The brand brief calls for a full digital ecosystem — marketing, ordering,
loyalty, an admin platform, and business intelligence. Building all of it at
once produces a fragile mess. This roadmap sequences it into phases that each
ship something usable, with the architecture growing underneath.

> **Status legend:** ✅ done · 🚧 in progress · 🔜 next · ⏳ planned

---

## Phase 1 — Brand experience ✅

The cinematic marketing site. Establishes the visual identity, design tokens,
and component foundation everything else builds on.

- [x] Design system (palette, typography, motion primitives)
- [x] Cinematic hero + scroll-reveal storytelling
- [x] Featured menu, loyalty teaser, visit/hours
- [x] Responsive + reduced-motion support
- [x] SEO metadata

---

## Phase 2 — Menu & online ordering 🚧

The first backend. Recommended approach so it reuses what you already run:

- **Database:** MySQL (you already have it in XAMPP) via **Prisma ORM**.
- **API:** Next.js Route Handlers + Server Actions.
- **Auth:** Auth.js (NextAuth) — email + Google, sessions in DB.
- **Payments:** PayPal + GCash (PH-friendly); Stripe optional.

Features:

- [x] Prisma + MySQL wired up; `Category / Product / ProductVariant / AddOn` modeled and seeded
- [x] Dynamic menu from DB (sizes S/M/L via variants, add-ons), with featured / seasonal / availability flags
- [x] Homepage menu reads live data (ISR); `GET /api/menu` endpoint; static fallback when DB is down
- [x] `Order / OrderItem` schema in place (status + fulfillment-type enums)
- [x] Cart + checkout (pickup / dine-in) — drawer, variants + add-ons, localStorage-persisted
- [x] Order placement via server action with **server-side price recompute** + confirmation page
- [x] Link add-ons to products in the seed
- [x] Staff order board (`/admin/orders`) — advance placed → brewing → ready → completed, cancel, auto-refresh
- [x] Auth + RBAC for `/admin` — credential login, DB-backed sessions, role hierarchy (Owner > Manager > Cashier > Barista); cancel restricted to Manager+
- [ ] Login rate-limiting + brute-force lockout (security hardening)
- [x] Customer-facing live status on the confirmation page (polls `/api/orders/[orderNumber]/status`)
- [ ] Payments (PayPal / GCash) — currently pay-at-counter
- [x] Customer accounts — sign-up / login, order history, loyalty dashboard at `/account` (favorites/preferences pending)
- [ ] Switch from `db push` to versioned migrations (`prisma migrate`) before production

## Phase 3 — Engagement layer 🚧

- [x] **Reservations** — date/time booking, per-slot availability with capacity + 90-min overlap **conflict prevention**, public booking + confirmation page, admin status workflow (pending → confirmed → seated → completed / cancelled)
- [ ] Reservation reminders (needs email/SMS integration)
- [x] **Loyalty (Brew Circle)** — points (1 per ₱10) + tiers (Bean/Roast/Reserve), auto-awarded on orders, shown on `/account` (rewards redemption + badges pending)
- [x] **Reviews** — star ratings, public submission, admin moderation (approve / hide / delete), public reviews section + average rating
- [ ] Review photo uploads
- [ ] **Gift cards** — purchase + redeem
- [x] **QR ordering** — per-table QR codes (`/admin/qr`) deep-link to `/order?table=N`; orders auto-tagged dine-in with their table, shown on the order board + confirmation (payment is pay-at-table for now)
- [x] **Events** — workshops/acoustic nights with images, public `/events` list + detail pages, RSVP with capacity limits, admin manager (publish + schedule)
- [ ] **Community** — featured stories, testimonials, social wall

## Phase 4 — Admin platform 🚧

A Shopify/Square/Toast-class back office at `/admin`.

- [x] **Admin shell** — sidebar nav, dashboard with live counts, role-gated links, responsive
- [x] **Menu management** — full CRUD, archive/restore, reorder, availability toggle, featured / best-seller / seasonal / limited flags, tags, prep time, display order
- [x] **Image management** — drag-drop upload, client-side compression/resize, DB-stored, served via `/api/images/[id]` (auth-gated upload)
- [x] **Audit log** — every admin mutation recorded; owner-viewable at `/admin/audit`
- [x] **Employees & RBAC** — Owner / Manager / Cashier / Barista hierarchy, enforced on routes **and** server actions
- [x] **Announcements** — scheduled promos/closures/events, public dismissible banner, admin manager (publish/window)
- [x] **Content CMS** — hero, about, contact & hours editable; public reads DB with brand.ts fallback
- [ ] **Gallery** + **Reviews** moderation
- [x] **Inventory** — stock items, low-stock alerts, suppliers, stock-movement audit trail (`/admin/inventory`)
- [x] **Financial reports** — CSV export (orders + daily sales, date-ranged) at `/admin/reports`; PDF/XLSX planned
- [ ] **Marketing suite** — coupons, campaigns, email/SMS, push (email/SMS need an external provider)

## Phase 5 — Business intelligence 🚧

- [x] **Analytics dashboard** (`/admin/analytics`) — revenue (total/today/7d), AOV, orders, top products, status breakdown, 14-day revenue trend, peak hours
- [ ] Customer retention / repeat-purchase, conversion
- [ ] Predictive: revenue forecasting, reorder suggestions, "what sells on rainy days"

---

## Cross-cutting (introduced progressively, hardened by Phase 4)

- **Security:** RBAC, 2FA, audit + activity logs, session management, rate
  limiting, CSRF + XSS protection, secure auth.
- **Reliability:** automated backups, disaster recovery, health checks.
- **Data model:** customers, products, variants, orders, order_items,
  reservations, loyalty_accounts, points_ledger, reviews, gift_cards,
  inventory_items, suppliers, employees, roles, campaigns, audit_logs.

---

## Suggested next step

Stand up Phase 2's foundation: add Prisma + MySQL, model `products` /
`categories` / `orders`, and replace [`lib/menu.ts`](./lib/menu.ts) with a live
query — turning the static menu into an owner-managed one.
