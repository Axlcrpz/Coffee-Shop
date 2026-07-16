# BREWfromHOME — Product Redesign Blueprint

A critical, grounded analysis of the platform and the target architecture to turn
it from a developer-built coffee site into a general commercial ordering platform.
Every finding below was verified against the actual code, not assumed.

Legend: ✅ shipped · 🔜 next phase · 🧭 design decision

---

## 0. Honest corrections to the brief

Two items in the brief are **partly misdiagnosed** — worth stating plainly so we
don't "fix" things that aren't broken:

- **"Users must create an account to browse the menu."** Not true in code.
  [`app/order/page.tsx`](../app/order/page.tsx) calls `getOrderableProducts()`
  with **no auth guard**; there is no middleware gating public routes. Browsing
  the menu, gallery, events, reviews, and even booking a reservation are all
  already public. The real gap is the **opposite**: reservations currently
  require *no* identity at all (see §5). So the desired guest-first model is
  ~90% already true; we mainly need to (a) gate the actions that should require
  login and (b) add clear sign-in prompts at those moments.
- **"Announcements never appear / the query is wrong."** The query
  ([`lib/announcements.ts`](../lib/announcements.ts)) and save action are
  **correct**. The actual causes were a **UX trap** (the create form defaulted to
  *unpublished*, so a new announcement was a silent draft) and **placement**
  (the banner rendered only on the homepage). Both fixed — see §6.

Everything else in the brief is a legitimate, confirmed problem.

---

## 1 & 2. Product model & variants — the core redesign ✅

**What's there today (confirmed):**
- `Product.basePrice` + `ProductVariant.priceDelta` (a *delta* off the base) +
  a global `AddOn` many-to-many. This is beverage-shaped and delta-priced.
- The seed ([`lib/menu.ts`](../lib/menu.ts)) is what creates "Medium +20 /
  Large +40" — it's seeded data, not an owner choice.
- The admin [`ProductForm`](../components/admin/ProductForm.tsx) has **no variant
  editor at all** — a single price field. So the owner literally cannot define
  sizes/prices today. This is the biggest functional gap.

**Target architecture (🧭 modifier-group model, POS-standard):**

```
Product            basePrice (nullable), flags, category, images[]
  └─ OptionGroup   name, required, minSelect, maxSelect, sortOrder, pricingMode
       └─ Option   name, price, isDefault, isAvailable, stock?, sortOrder
```

- **`pricingMode = ABSOLUTE | ADD`** on the group is the key decision:
  - *ABSOLUTE* (e.g. "Size": Small ₱89 / Medium ₱109) — the selected option
    **sets** the line's base price. The owner types the real price for each.
    **No system-generated deltas, ever.**
  - *ADD* (e.g. "Add-ons": Oat milk +₱15) — options **add** to the line price.
- `required` + `minSelect/maxSelect` express "pick exactly one size" vs.
  "choose up to 3 add-ons" vs. "no options at all" (product with just a base
  price). This covers coffee, cake slices (quantity only), rice meals (add rice,
  drinks), and merch (color/size) with **zero product-type assumptions**.
- **Per-option inventory** (`stock`) enables per-variant stock (e.g. merch size).
- **Migration path:** add the new tables, migrate existing `ProductVariant` →
  an ABSOLUTE "Size" group (converting `basePrice + delta` → absolute price) and
  `AddOn` → per-product ADD groups; switch the order/pricing engine and admin
  UI over; then retire the old tables.
- The pricing engine (server-authoritative, in `placeOrder`) recomputes:
  `line = (ABSOLUTE option price ?? basePrice) + Σ(ADD option prices)`, all from
  the DB — the client cart stays untrusted.
- Admin needs a **dynamic option-group editor** (add/remove groups, options,
  prices, required/limits, per-option stock) — the largest new UI.

---

## 3. Global image system ✅

**Confirmed:** uploads preserve aspect ratio, but render used fixed-height
`object-cover` → aggressive cropping. **Shipped:** a
[`SmartImage`](../components/ui/SmartImage.tsx) component that never crops by
default (aspect-aware `object-contain` on a soft brand background, lazy-loaded,
async-decoded), now used on product cards, event cards/detail, and admin
previews. **Next:** admin-selectable fit (contain/cover/fill) + focal point,
persisted on the image or its usage; optimized thumbnail variants. `SmartImage`
already accepts `fit` and `focal` props so wiring is incremental.

---

## 4. Payment architecture ✅

Implemented and verified end-to-end: methods CRUD (OWNER-only), checkout method
selection, per-order `Payment` (amount server-bound to the order total), customer
proof upload, manual admin verification, and a `PaymentEvent` status-history
trail. Nothing auto-approves. Design:

- **`PaymentMethod`** (OWNER-managed): `name`, `kind` (GCASH/MAYA/BANK/CASH/…),
  `qrImageId`, `accountNumber`, `accountName`, `instructions`, `isActive`,
  `priority`.
- Checkout: choose **Pay online / Pay at store / Cash on pickup / Pay on
  delivery**. Online → show method instructions + QR + **upload payment proof**.
- **`Payment`** per order: `transactionRef` (generated), `method`, `amount`,
  `status` (PENDING → SUBMITTED → VERIFIED/REJECTED), `proofImageId`,
  `verifiedBy`, timestamps. **Never auto-approves** — an OWNER/MANAGER verifies
  manually. Every transition writes an `AuditLog` + `PaymentEvent` (status
  history).
- Fraud hygiene: server-side amount binding (never trust client), one-proof-per
  -payment, rate-limited uploads, immutable audit trail, OWNER-only config.

---

## 5. Customer experience / auth ✅

Guest-first is already the reality for browsing. Work to do:
- Keep browse/search/gallery/reviews/announcements **public**.
- **Require login** (with a friendly inline prompt + redirect-back) for: placing
  an order, **reserving a table** (currently ungated — tighten), tracking
  orders, earning/redeeming loyalty, leaving reviews, favorites, profile.
- Add a "continue as guest vs. sign in" step at checkout (guests can still order;
  loyalty only accrues when signed in).

---

## 6. Announcements ✅

- Create form now **defaults to Published** (the owner's intent) — no more silent
  drafts. ([`AnnouncementManager`](../components/admin/AnnouncementManager.tsx))
- Banner moved into the **root layout** via
  [`SiteAnnouncements`](../components/site/SiteAnnouncements.tsx) so it shows on
  **every page**, not just the homepage. _Verified: a published announcement
  appears on `/order` (and other dynamic routes)._
- Note: fully-static routes reflect changes on revalidation; `saveAnnouncement`
  already calls `revalidatePath("/")` and `/order`.

---

## 7. Product & order notes ✅

- **Item-level** note per cart line ("less sugar", "no onions").
- **Order-level** note (exists as `Order.notes`; surface it in the UI).
- **Delivery-level** instructions ("ring the bell", "leave at guard house") —
  lands with §8. All notes visible on the admin order/board views.

---

## 8. Delivery workflow ✅

Practical, no logistics platform:
- Fulfillment: **Pickup | Delivery** (+ existing dine-in via table QR).
- Delivery requires: full address, phone, landmark, delivery instructions.
- Status flow: `AWAITING_RIDER → rider accepts → rider sets fee → customer
  approves quoted fee → PREPARING → OUT_FOR_DELIVERY → DELIVERED`.
- Model additions: delivery fields on `Order`, a `deliveryFee`, a
  `feeApprovedAt`, and status history. No GPS/routing/marketplace.

---

## 9. Cross-cutting business-logic review 🔜

Findings to address in later phases: reservations need identity + confirmation
lifecycle; order statuses should unify pickup/dine-in/delivery; inventory should
decrement on order for stock-tracked options; the static `lib/menu.ts` fallback
should not shape the data model; audit coverage should extend to payments.

---

## Phased roadmap

| Phase | Scope | Status |
| ----- | ----- | ------ |
| **0** | Announcement fix + global no-crop image system | ✅ done |
| **1** | Product/OptionGroup/Option model + migration + pricing engine + admin option editor + order UI | ✅ done |
| **2** | Payments module (methods, proof upload, manual verification, audit) | ✅ done |
| **3** | Delivery workflow + notes (item/order/delivery) | ✅ done |
| **4** | Auth/UX tightening (gate reservations + reviews, redirect-back, guest-checkout nudge) | ✅ done |
| **5** | ✅ inventory-decrement-on-order · ✅ pricing engine extracted + unit-tested · ✅ interactive QR payment lightbox · ✅ image focal/fit admin controls | ✅ done |

Each phase ships with a migration, tests, and Docker verification, consistent
with [`production-hardening.md`](./production-hardening.md).
