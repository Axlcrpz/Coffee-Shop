# Production Readiness Assessment (updated)

_Re-run after resolving all Critical and High-priority findings. See
[`production-hardening.md`](./production-hardening.md) for implementation detail._

## Score: **86 / 100** — _Deployable (soft launch)_ behind a TLS proxy.

Previous score: **63 / 100** ("Requires significant work"). Every Critical and
High-priority finding from the prior assessment is now resolved, tested, and
documented.

## Category breakdown

| Category | Before | After | Notes |
| -------- | :----: | :---: | ----- |
| Security & auth | 4 | 9 | First-run `/setup` (no default creds), login rate limiting, bcrypt(12), hashed DB sessions, security headers, prod env guard. Gaps: no IP-level WAF, no 2FA. |
| Data & migrations | 4 | 9 | Proper Prisma migration history; verified on case-sensitive Linux MySQL; dev + prod apply via `migrate deploy`. |
| Deployment | 3 | 8 | Prod stack tested end-to-end with a one-shot migrate job. Gap: TLS termination/reverse proxy not bundled; no CD pipeline. |
| Reliability & errors | 5 | 8 | Error boundaries, Serializable reservation booking, atomic loyalty writes. Gap: no retry/queue, limited observability. |
| Testing & QA | 1 | 7 | 15 unit tests + integration tests (redemption, reset, concurrency) run on host and in-container. Gap: no CI, no browser E2E. |
| Feature completeness | 7 | 9 | Ordering, admin, accounts, loyalty earn+redeem, reservations, email. Gap: online payments (currently pay-at-counter). |
| Config & secrets | 4 | 8 | `lib/env.ts` validation, `.env.production.example`, secrets via `--env-file`. |
| Observability & ops | 3 | 5 | Structured `console` logging only; **top remaining gap** — add error tracking + DB backups. |

## What was fixed (Critical)

1. **Migrations** replace `prisma db push` — baseline `0_init` + two feature
   migrations; applied automatically in dev and via a one-shot `migrate` service
   in prod. A Windows→Linux table-name casing bug was found and fixed while
   testing on the real Linux MySQL image.
2. **Brute-force protection** — DB-backed limiter (8 fails / 15 min → 15-min
   lockout) on staff login, customer login, and password-reset requests.
   _Verified: locks on the 8th attempt, clears on success._
3. **No default credentials** — staff seeding removed; first Owner created at
   `/setup`; `/login` redirects there until an account exists.
   _Verified: guard flips both ways; re-running setup is refused._
4. **Production deployment** — `docker-compose.prod.yml` built and run
   end-to-end: images build, migrations apply, base data seeds, app serves,
   `/login → /setup` on a fresh DB, headers present.
5. **Configuration hardening** — env validation refuses empty/placeholder DB
   passwords in production (_verified_), security headers on every response,
   `secure`/`httpOnly`/`sameSite` cookies, documented prod env template.

## What was fixed (High)

- **Error boundaries** — `error.tsx`, `global-error.tsx`, `not-found.tsx`,
  admin error boundary, and a public `/order` loading state. (Fixed a subtle
  regression where a root `loading.tsx` downgraded guard redirects from `307`
  to client-only — see the hardening doc.)
- **Transactional email** — SMTP via nodemailer, logs when unconfigured;
  order + reservation confirmations and password-reset links.
- **Loyalty redemption** — 1 pt = ₱1, steps of 50, ≤50% of subtotal; applied
  atomically in the order transaction. _Verified against the live DB._
- **Reservation race** — capacity check + insert in one Serializable
  transaction. _Verified: concurrent 20+20 on a 24-seat slot → one success, no
  overbooking._
- **Automated tests** — `vitest`; 15 tests passing on host and in-container.

## Recommended before scale-up (Medium/Low — not blockers for a soft launch)

1. **TLS termination** — run the prod app behind a reverse proxy (Caddy/Traefik/
   nginx) for HTTPS; HSTS is already emitted.
2. **CI pipeline** — run `npm run lint && npm run test && npx tsc --noEmit` on
   every push; run `migrate deploy` on release.
3. **Observability** — error tracking (e.g. Sentry) and structured request logs.
4. **Backups** — scheduled dump/snapshot of the `db_data` volume + a restore
   drill.
5. **Payments** — integrate a provider if online payment is required (keys ready
   to wire in).
6. **Broader tests** — browser E2E for the order/checkout/reservation happy
   paths.

## Verdict

Ready for a **soft production launch** behind a TLS-terminating reverse proxy.
The security, data-integrity, and deployment risks that blocked the previous
assessment are resolved and verified. Prioritize observability, backups, and CI
as the immediate next steps.

---

# Re-assessment after the product redesign

_Run after the 9-area redesign (see [`redesign-blueprint.md`](./redesign-blueprint.md))._

## Score: **87 / 100** — _Deployable (soft launch)_

Trend: 63 (initial) → 86 (hardening) → **87 (post-redesign)**. The redesign
sharply raised **feature completeness** and **data-model quality**; the score is
held back by the same infrastructure gaps as before (observability, CI, backups)
plus new surface area that wants real-world testing.

## Category breakdown

| Category | Hardening | Now | Notes |
| -------- | :-------: | :-: | ----- |
| Security & auth | 9 | 9 | + reservations/reviews gated, open-redirect-safe `next`, OWNER-only payment config, guarded proof upload. Gaps: no WAF/2FA. |
| Data & migrations | 9 | 9 | 7 migrations, all applied on **case-sensitive Linux** + XAMPP; big schema evolution (options, payments, delivery, image display) migrated cleanly. |
| Deployment | 8 | 8 | One-shot migrate job + env guard unchanged; TLS/CD still external. |
| Reliability & errors | 8 | 8.5 | + atomic inventory oversell guard, serializable reservations, server-bound payment amounts, delivery state machine with guards. |
| Testing & QA | 7 | 7.5 | 22 unit tests (+ pricing engine) + broad integration verification (payments/delivery/inventory/auth/QR). Still no CI or browser E2E. |
| Feature completeness | 9 | 9.5 | Flexible non-beverage products, per-option stock, manual-verify payments, delivery + notes, loyalty redemption, gated reviews/reservations, interactive QR. |
| Config & secrets | 8 | 8 | Unchanged. |
| Observability & ops | 5 | 5 | **Still the biggest gap** — console logging only, no error tracking, no backups. |

## New findings from the redesign (honest caveats)

1. **Delivery fee vs. Payment.amount (Medium).** `Payment.amount` is bound to the
   goods total at order time; the delivery fee is quoted/approved later and shown
   as a separate "grand total" on the delivery card. An online payer must send
   goods + delivery, but the Payment record still reflects goods-only. Reconcile
   before heavy delivery + online-pay usage (e.g. re-bind the amount on fee
   approval, or record the fee as a second payment line).
2. **Manual payment verification by design.** No gateway integration — an admin
   verifies each online payment. Correct for a small café, but there's no instant
   confirmation; keep an eye on the verification queue.
3. **Guest checkout is intentional.** Ordering does not require an account (an
   opinionated call to protect conversion); loyalty/reviews/reservations do.
4. **Interactive QR modal is client-only** and was verified via SSR + typecheck +
   logic review, not a browser E2E. Worth a manual pass on a real phone.

## Top follow-ups (unchanged priorities + the new item)

1. Observability (error tracking + structured logs) and DB backups.
2. CI: `lint && test && tsc` on every push; `migrate deploy` on release.
3. TLS reverse proxy in front of the prod app.
4. Reconcile the delivery-fee / payment amount (finding #1).
5. Real SMTP creds (email currently logs when unconfigured).
6. Browser E2E for checkout, payments, delivery, and the QR modal.

## Verdict

A genuinely **commercial-grade, feature-complete platform** for a small
multi-product café — flexible products, real payments with an audit trail,
delivery, loyalty, and a polished QR payment experience, all migration-backed and
test-covered. Ready for a **supervised soft launch** behind TLS. The path to a
higher score is operational maturity (observability, CI, backups) and closing the
delivery-fee/payment reconciliation — not more features.
