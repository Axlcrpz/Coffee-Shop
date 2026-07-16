# BREWfromHOME

> Your favorite coffee corner away from home.

The premium digital experience for BREWfromHOME — a cozy neighborhood coffee
shop.

**Status**
- ✅ **Phase 1 — Brand experience:** cinematic marketing site.
- ✅ **Production hardening:** Prisma migrations, login rate limiting, secure
  first-run `/setup` (no default credentials), tested prod Docker deploy,
  environment validation + security headers, error boundaries, transactional
  email, loyalty redemption, race-safe reservations, and automated tests. See
  [`docs/production-hardening.md`](./docs/production-hardening.md).
- ✅ **Phase 2 — Menu & ordering:** the menu is served from
  **MySQL via Prisma** (`/api/menu` + static fallback), and a full **online
  ordering flow** is live at `/order` — browse, add to cart (sizes + add-ons),
  checkout (pickup / dine-in), and order confirmation, with prices recomputed
  server-side. A **staff order board** at `/admin/orders` — behind a credential
  login with **role-based access control** — advances orders through their
  stages, and the customer's confirmation page **live-tracks** that status.
  Full plan in [`ROADMAP.md`](./ROADMAP.md).

---

## Tech stack

| Layer      | Choice                                  |
| ---------- | --------------------------------------- |
| Framework  | **Next.js 14** (App Router)             |
| Language   | **TypeScript**                          |
| Styling    | **Tailwind CSS** + design tokens        |
| Motion     | **Framer Motion**                       |
| Icons      | **lucide-react**                        |
| Fonts      | Playfair Display + Inter (`next/font`)  |
| Database   | **MySQL** (XAMPP or Docker)             |
| ORM        | **Prisma 6**                            |
| Packaging  | **Docker** + docker-compose (dev & prod)|

> Prisma is intentionally pinned to **v6**. Prisma 7 removed `url` from the
> schema and requires driver adapters — heavier and newer than we want for a
> stable foundation. Revisit when v7's adapter story matures.

---

## Run with Docker (recommended)

Spin up the whole stack (Next.js + its own MySQL) with one command — no need to
install Node or run `npm` yourself:

```bash
docker compose up -d --build   # then open http://localhost:3000
```

Both containers use `restart: unless-stopped`, so with Docker Desktop set to
start on login the app is **always available at the link** — just like your
XAMPP apps. A one-click `start.cmd` is included. Full guide:
[docs/DOCKER.md](docs/DOCKER.md).

## Getting started (without Docker)

### 1. Install Node.js (one-time)

Needs **Node.js 18.18+** (20 LTS recommended). Verify:

```bash
node --version
npm --version
```

### 2. Install dependencies

From this folder (`C:\xampp\htdocs\brewfromhome`):

```bash
npm install
```

### 3. Set up the database (Phase 2)

Start **MySQL** (XAMPP Control Panel → Start MySQL). The connection string lives
in `.env` (copy from [`.env.example`](./.env.example)); XAMPP defaults to user
`root` with an empty password.

```bash
npm run db:push     # create the brewfromhome tables from the schema
npm run db:seed     # populate categories, products, variants, add-ons
```

Handy database scripts:

```bash
npm run db:studio   # browse/edit data in Prisma Studio (GUI)
npm run db:reset    # wipe + recreate + reseed (DEV ONLY — destroys data)
npm run db:demo-orders  # create sample orders for the staff board (/admin/orders)
```

### Admin & staff login

**There are no default credentials.** On a fresh install (zero staff accounts),
`/login` redirects to **`/setup`**, where you create the first **Owner** account
(minimum 10-character password). Once that exists, sign in at **`/login`** to
reach the staff board at **`/admin/orders`**, and create additional staff from
the admin UI.

Any staff can advance orders; **cancelling requires Manager+**. Passwords are
bcrypt-hashed (cost 12); sessions are DB-backed via an httpOnly cookie that holds
only a random token (its SHA-256 hash is stored server-side). Logins are
rate-limited (8 failures / 15 min → 15-min lockout). See
[`docs/production-hardening.md`](./docs/production-hardening.md) for the full
security model.

### 4. Run

```bash
npm run dev         # → http://localhost:3000
```

> Next.js runs on its **own** dev server (port 3000) — it does **not** use
> Apache/XAMPP. We only use XAMPP for MySQL.

### Other scripts

```bash
npm run build       # production build
npm run start       # serve the production build
npm run lint        # eslint
```

---

## How the menu data flows

```
prisma/schema.prisma ──db:push──► MySQL (brewfromhome)
        ▲                              │
        │ seed                         │ Prisma query
prisma/seed.ts ──imports──► lib/menu.ts (static fallback + seed source)
                                       │
                              lib/products.ts  ── getFeaturedProducts() / getFullMenu()
                                       │              (falls back to lib/menu.ts if DB is down)
                       ┌───────────────┴───────────────┐
            components/sections/MenuHighlights      app/api/menu/route.ts
              (homepage, ISR every 5 min)              (GET JSON)
```

If MySQL is unreachable or the tables are empty, `lib/products.ts` quietly
serves the static menu in [`lib/menu.ts`](./lib/menu.ts), so the site never
breaks — important for resilience and for environments without a database.

---

## Project structure

```
brewfromhome/
├─ prisma/
│  ├─ schema.prisma      # data model: Category, Product, Variant, AddOn, Order, OrderItem
│  └─ seed.ts            # seeds the DB from lib/menu.ts
├─ app/
│  ├─ layout.tsx         # fonts, metadata, <html> shell
│  ├─ page.tsx           # composes the landing sections (ISR: revalidate 300s)
│  ├─ globals.css        # Tailwind + base styles + ambient lighting
│  ├─ api/menu/route.ts  # GET /api/menu — live menu JSON
│  ├─ order/             # ordering flow: page, checkout, [orderNumber], actions.ts (placeOrder)
│  ├─ login/             # staff login page + login/logout server actions
│  └─ admin/             # staff-only: layout auth guard + orders board (RBAC)
├─ components/
│  ├─ site/              # Navbar, Footer
│  ├─ sections/          # Hero, Experience, MenuHighlights (DB-backed), Loyalty, Visit
│  ├─ order/             # CartProvider, AddToCart, CartDrawer, OrderHeader, OrderMenu, OrderStatusTracker
│  └─ ui/                # Button, Container, Reveal (motion primitive)
├─ lib/
│  ├─ brand.ts           # ← edit store name, hours, address, socials here
│  ├─ menu.ts            # static menu — fallback + seed source
│  ├─ products.ts        # data-access layer (menu + orderable products)
│  ├─ orders.ts          # order queries (getOrderByNumber)
│  ├─ cart.ts            # cart types + helpers (client-safe)
│  ├─ auth.ts            # sessions, password hashing, requireStaff() + RBAC
│  ├─ prisma.ts          # PrismaClient singleton
│  └─ utils.ts           # cn() class helper
├─ .env                  # DATABASE_URL (gitignored)
└─ tailwind.config.ts    # brand color + type tokens
```

---

## Editing content

- **Store info** — [`lib/brand.ts`](./lib/brand.ts): name, tagline, hours,
  address, phone, email, socials, currency.
- **Menu** — now lives in **MySQL**. Edit via `npm run db:studio`, or change the
  seed data in [`lib/menu.ts`](./lib/menu.ts) and run `npm run db:seed`. (A
  no-code admin UI is planned in Phase 4.)

---

## Design tokens

The palette comes straight from the brand brief and the store's warm interior:

| Token      | Hex       | Use                        |
| ---------- | --------- | -------------------------- |
| `ivory`    | `#F8F7F3` | Page background            |
| `cream`    | `#F4EDE4` | Alternating sections       |
| `beige`    | `#DCCBB5` | Accents                    |
| `stone`    | `#C9B79C` | Hover / secondary accents  |
| `coffee`   | `#6F4E37` | Secondary text, icons      |
| `espresso` | `#4B3621` | Primary text, dark section |
| `gold`     | `#E7C99B` | Warm ambient glow, rewards |

Fonts: **Playfair Display** (headings) + **Inter** (body).
