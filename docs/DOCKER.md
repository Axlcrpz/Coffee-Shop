# Running BREWfromHOME with Docker

The goal: **open a browser link and the app is just there** — no opening a
terminal and running `npm run dev` each time, the way your XAMPP/PHP projects
"just work" because Apache is always running.

Docker gives us the same thing: the app **and** its MySQL database run as
background containers that **auto-start with Docker Desktop**. Once set up, the
app lives at <http://localhost:3000> permanently.

---

## What's in the box

| File | Purpose |
| ---- | ------- |
| `Dockerfile` | Multi-stage build: `dev` (hot reload) and `runner` (production standalone) |
| `docker-compose.yml` | **Dev** stack — `app` (Next.js) + `db` (MySQL 8) |
| `docker-compose.prod.yml` | **Production** stack (separate, doesn't affect dev) |
| `.dockerignore` | Keeps host `node_modules`/`.next` out of the image |
| `start.cmd` / `stop.cmd` | One-click start / stop on Windows |

The stack is **self-contained**: it runs its own MySQL (in a Docker volume,
`db_data`), separate from your XAMPP MySQL. On startup the app container
**applies Prisma migrations (`prisma migrate deploy`) and seeds the menu**
automatically. **No staff accounts are seeded** — on first run, create the
Owner account at [`/setup`](http://localhost:3000/setup) (there are no default
credentials).

> Ports: the app is on **3000**. The container's MySQL is **not** published to
> the host (the app reaches it internally as `db:3306`), so it never clashes
> with XAMPP's MySQL. Add `ports: ["3308:3306"]` to the `db` service if you want
> to connect a host tool like MySQL Workbench.

---

## Prerequisites

- **Docker Desktop** for Windows (WSL2 backend). Verify:
  ```bash
  docker --version
  docker compose version
  ```

---

## Quick start

From `C:\xampp\htdocs\brewfromhome`:

```bash
docker compose up -d --build
```

First run pulls images and builds (a few minutes). Then open
<http://localhost:3000>. That's it.

- **First-time setup:** visit <http://localhost:3000/setup> to create the Owner
  account. `/login` redirects here automatically while no staff exist. There
  are **no default credentials**.
- Logs: `docker compose logs -f app`
- Stop: `docker compose down` (data is preserved in the `db_data` volume)
- Rebuild after dependency changes: `docker compose up -d --build --renew-anon-volumes`
  (the `--renew-anon-volumes` flag refreshes the container's `node_modules` so
  newly added packages are present)
- Run the test suite: `docker compose exec app npm test`

Editing source on the host hot-reloads inside the container (file polling is
enabled for Windows).

---

## Make it "always there" (auto-start)

1. In **Docker Desktop → Settings → General**, enable
   **"Start Docker Desktop when you sign in to your computer."**
2. Run `docker compose up -d` once.

Because both services use `restart: unless-stopped`, Docker brings them back up
every time it starts. After a reboot, the app is already running at
<http://localhost:3000> — just open your bookmark.

**Even more one-click:** put a shortcut to `start.cmd` in your Startup folder
(`Win+R` → `shell:startup`). It starts the stack and opens the browser.

---

## Dev vs production

- **Dev** (`docker-compose.yml`): bind-mounts your source, runs `next dev` with
  hot reload, empty-password MySQL for parity with XAMPP.
- **Production** (`docker-compose.prod.yml`): builds the Next.js **standalone**
  output and runs `node server.js`. It has three services:
  - `db` — MySQL with a real root password (`DB_ROOT_PASSWORD`).
  - `migrate` — a **one-shot job** that runs `prisma migrate deploy` and seeds
    the base menu, then exits. The `app` waits for it
    (`service_completed_successfully`), so schema changes are applied on every
    deploy without a manual step.
  - `app` — the standalone server, gated behind the DB healthcheck + migrate job.

  Copy `.env.production.example` → `.env.production`, set a strong
  `DB_ROOT_PASSWORD`, then:
  ```bash
  docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
  ```
  The app **refuses to start** in production if `DATABASE_URL` has an empty or
  placeholder password (see `lib/env.ts`). On first run, create the Owner at
  `/setup`. Configurable via `.env.production`: `APP_PORT` (host port),
  `APP_URL` (used in emails), and `SMTP_*` (transactional email; when unset,
  emails are logged instead of sent).

The two are completely separate, so the Docker dev workflow **never interferes
with production**.

---

## Troubleshooting

| Symptom | Fix |
| ------- | --- |
| `port is already allocated` on 3000 | Stop whatever else uses 3000 (e.g. a local `npm run dev`), then retry. |
| App can't reach the DB | It waits for the DB healthcheck; check `docker compose logs db`. |
| Edits don't hot-reload | Confirm `WATCHPACK_POLLING=true` (set in compose) and that the bind mount is active. |
| Want a clean database | `docker compose down -v` removes the `db_data` volume; next `up` re-runs migrations, re-seeds the menu, and reopens `/setup`. |
| Newly added npm package "not found" in the container | The anon `node_modules` volume is stale — `docker compose up -d --build --renew-anon-volumes`. |
| Prisma engine errors | The image installs `openssl`; rebuild with `--build` so the Linux client regenerates. |
| `migrate deploy` fails: "table already exists" | The DB predates migrations. Baseline it: `prisma migrate resolve --applied 0_init`, or reset dev data with `down -v`. |
