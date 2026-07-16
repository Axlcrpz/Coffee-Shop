# Production Hardening & Architecture Changes

This document records the production-readiness work: what changed, why, and how
to operate it. It complements [`DOCKER.md`](./DOCKER.md).

---

## 1. Database migrations (replaces `db push`)

**Before:** the schema was synced with `prisma db push` on every boot — fine for
prototyping, unsafe for production (no history, no reversibility, silent drift).

**Now:** a proper migration history lives in `prisma/migrations/`:

| Migration | Contents |
| --------- | -------- |
| `0_init` | Baseline — the full schema as it stood when migrations were adopted. |
| `…_add_rate_limit` | `RateLimit` table for brute-force protection. |
| `…_loyalty_and_password_reset` | `Order.discount` + `Order.pointsRedeemed`; `PasswordResetToken` table. |

**Workflow**
- Create a migration during development: `npm run db:migrate -- --name <change>`
  (wraps `prisma migrate dev`).
- Apply pending migrations (CI/containers/prod): `npm run db:deploy`
  (`prisma migrate deploy`).
- The **dev** container runs `prisma migrate deploy` on boot.
- The **prod** stack runs it in a dedicated one-shot `migrate` service.

**Baselining an existing DB** (a database created by the old `db push`):
```bash
prisma migrate resolve --applied 0_init
```
This marks the baseline as already applied so `migrate deploy` won't try to
re-create existing tables.

---

## 2. Brute-force protection (rate limiting)

`lib/rate-limit.ts` + the `RateLimit` model implement a per-key
failed-attempt counter with a lockout window.

- **Policy:** 8 failures within 15 minutes → locked for 15 minutes.
- **Keys:** `staff-login:<email>`, `customer-login:<email>`,
  `pwreset:<email>` (password-reset requests are throttled too).
- **Applied to:** staff login (`app/login/actions.ts`), customer login
  (`app/account/actions.ts`), and password-reset requests
  (`app/account/forgot/actions.ts`).
- **Fail-open:** if the limiter table is unavailable, logins are allowed rather
  than blocked — availability over strictness for a café.
- On a successful login the key is cleared.

---

## 3. First-run setup (no default credentials)

**Before:** the seed created `owner@brewfromhome.coffee` / `brew-owner-123`.
Shipping known credentials is a critical risk.

**Now:**
- The seed creates **no staff accounts**.
- `/login` redirects to `/setup` whenever zero users exist.
- `/setup` (`app/setup/`) creates the first **Owner** account
  (min 10-char password), then signs them in. It refuses once any user exists,
  so it can't be used to mint extra admins later.
- Additional staff are created from the authenticated admin UI.

---

## 4. Production Docker deployment

`docker-compose.prod.yml` is a three-service stack:

1. **`db`** — MySQL 8 with a real root password (`DB_ROOT_PASSWORD`).
2. **`migrate`** — one-shot job (`Dockerfile` `migrator` stage) that runs
   `prisma migrate deploy && prisma db seed`, then exits. `app` depends on it
   with `service_completed_successfully`.
3. **`app`** — the Next.js **standalone** server (`node server.js`).

Deploy:
```bash
cp .env.production.example .env.production   # then edit secrets
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Verified end-to-end: image builds, migrations apply, base data seeds, the app
serves, `/login` → `/setup` on a fresh DB, and security headers are present.

---

## 5. Configuration hardening

- **`lib/env.ts`** — validates the environment. Requires `DATABASE_URL`; in
  production it **refuses to boot** with an empty or `changeme` password.
  Validation is skipped during `next build` (no DB needed then). The pure
  `evaluateEnvProblems()` is unit-tested.
- **Security headers** (`next.config.mjs`, applied to every route):
  `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, and `Strict-Transport-Security` (production only).
  `x-powered-by` is disabled.
- **Cookies** — session cookies are `httpOnly`, `sameSite=lax`, `path=/`, and
  `secure` in production (staff `bfh_session` and customer `bfh_customer`).
- **`.env.production.example`** documents every production variable.

---

## 6. Error boundaries & loading states

App Router boundaries added:

| File | Role |
| ---- | ---- |
| `app/error.tsx` | Recoverable route errors (Try again / Go home). |
| `app/global-error.tsx` | Root-layout errors (self-contained, inline styles). |
| `app/not-found.tsx` | Branded 404. |
| `app/admin/error.tsx` | Admin-section error boundary. |
| `app/order/loading.tsx` | Loading state for the public ordering flow. |

> **Gotcha — `loading.tsx` vs. redirect guards.** A `loading.tsx` introduces a
> Suspense boundary; if it sits over (or above) a page that calls `redirect()`
> in an `async` server component, Next streams a `200` before the redirect runs,
> silently downgrading the guard's `307` to a client-only redirect. We therefore
> **do not** place `loading.tsx` at the root or over guarded segments
> (`/login`, `/setup`, `/admin/*`, `/account/*`) — only on public,
> non-redirecting routes like `/order`. All guard redirects were verified to
> return HTTP `307` after this change.

---

## 7. Transactional email

`lib/email.ts` sends via SMTP (nodemailer) when configured, otherwise **logs**
the message (so dev/staging still show what would go out). Email failures are
swallowed — they never break the underlying request.

- **Order confirmation** — sent from `placeOrder` when an email is provided.
- **Reservation confirmation** — sent from `createReservation`.
- **Password reset** — one-hour, single-use, SHA-256-hashed token link.

Configure with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
and `APP_URL` (for links).

---

## 8. Loyalty redemption

Members earn 1 point per ₱10 (unchanged) and can now **redeem** points at
checkout:

- 1 point = ₱1, redeemed in steps of 50, capped at 50% of the subtotal.
- The checkout UI shows the option to signed-in members with a sufficient
  balance (balance fetched via `/api/account/loyalty`).
- **Server-authoritative & atomic:** `placeOrder` re-reads the balance, clamps
  the request (`lib/loyalty.ts` `clampRedeem`), and writes the order + point
  debit/credit inside a single transaction, so a member's balance can never
  drift from what was actually charged.

---

## 9. Reservation race condition

**Before:** capacity was checked, then the row was inserted in a separate step —
two simultaneous bookings could both pass the check and overbook.

**Now:** the capacity check **and** insert run inside one **Serializable**
transaction (`app/reserve/actions.ts`). Serialization conflicts/deadlocks
(`P2034`) and reference collisions (`P2002`) are retried; if the slot fills up
mid-transaction the booking is rejected cleanly.

---

## 10. Automated tests

`vitest` with tests under `tests/`:

- `loyalty.test.ts` — earning, tiers, and redemption clamping (the money math).
- `env.test.ts` — environment validation rules.
- `reservations.test.ts` — slot/time parsing and capacity constants.

Run locally with `npm test`, or in the container with
`docker compose exec app npm test`.
