# GitHub Org Radar

Internal dashboard for a GitHub organization: repository inventory, lines of code, technology detection, unused dependency signals, Docker image sizing, activity, and branch snapshots. Built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, and **Prisma**.

## Features

- **Dashboard** with summary KPIs, scan trend chart, primary-language distribution, and stale-repository buckets (30 / 60 / 90 days).
- **Repositories** table with search, filters (technology, activity, Docker, dependencies), sorting, pagination, CSV export, and status badges (Active / Stale, No Docker, Unused deps).
- **Repository detail** with technology breakdown, unused dependency list, branches, Docker metadata, activity history, and last scan time.
- **Scan orchestration** via **Scan now** (UI/API) or **cron-compatible** `GET /api/cron/scan` with `x-cron-secret`.
- **Layered architecture**: `app/`, `components/`, `lib/`, `services/`, `repositories/`, `prisma/`, `types/`, `jobs/`.
- **GitHub REST client** with retries and rate-limit aware backoff; **mock mode** when no token is configured.
- **Analyzers**: LOC via `cloc` when available (mock fallback), dependency adapters (Node depcheck hook, Maven/Gradle/Python placeholders), Docker registry placeholder with mock sizing.

## Prerequisites

- Node.js 20+
- PostgreSQL 14+
- npm

## Quick start

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   ```bash
   cp .env.example .env
   ```

   Set `DATABASE_URL` to your PostgreSQL database.

3. **Create schema and seed demo data**

   ```bash
   npm run db:push
   npm run db:seed
   ```

4. **Run the app**

   ```bash
   npm run dev
   ```

5. **Sign in**

   Open [http://localhost:3000/login](http://localhost:3000/login).  
   Default password (from `.env.example`): `changeme` — override with `INTERNAL_DASHBOARD_PASSWORD`.

6. **Explore**

   - [http://localhost:3000/dashboard](http://localhost:3000/dashboard)
   - [http://localhost:3000/repositories](http://localhost:3000/repositories)
   - [http://localhost:3000/scans](http://localhost:3000/scans)
   - [http://localhost:3000/settings](http://localhost:3000/settings)

## PostgreSQL (required for `db:push` / `db:seed`)

**Error `P1001: Can't reach database server`** means nothing is listening on the host/port in `DATABASE_URL` (usually `localhost:5432`).

1. **Docker Desktop** — Start the app and wait until Docker is “running” (the daemon must be up; `docker ps` should work).
2. **Start Postgres** (from the project root):

   ```bash
   npm run db:up
   ```

   (Same as `docker compose up -d`.)

   Or a one-off container:

   ```bash
   docker run --name gh-dash-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=github_dashboard -p 5432:5432 -d postgres:16
   ```

3. **Match `.env`** to the container (default in `.env.example`):

   ```env
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/github_dashboard?schema=public"
   ```

4. Retry:

   ```bash
   npm run db:push
   npm run db:seed
   ```

**Without Docker:** install PostgreSQL (e.g. [Postgres.app](https://postgresapp.com/) or `brew install postgresql@16`), create a database named `github_dashboard`, and point `DATABASE_URL` at it.

## Switching from mock data to live GitHub

By default, if `GITHUB_TOKEN` is **empty**, the app uses **mock** repositories defined in `lib/mock-repo-templates.ts` (organization `demo-org`), aligned with the Prisma seed.

To use the **live GitHub API**:

1. Create a PAT with at least `repo` and `read:org` (workflow/actions data is optional for the current lightweight scan).
2. Set in `.env`:

   ```env
   GITHUB_TOKEN="ghp_..."
   GITHUB_ORG="your-org-login"
   GITHUB_USE_MOCK="false"
   ```

3. Run **Scan now** on the dashboard. **Live scans** call `GET /orgs/{org}/repos` (paginated), then per repository: `GET /repos/{owner}/{repo}/languages` (primary language + approximate LOC from byte counts), a `Dockerfile` existence check via the Contents API, and GitHub Packages (`/orgs/.../packages/container/.../versions`) to resolve **GHCR image size** when the container package name matches the repo (trying lowercase names). Add the **`read:packages`** scope for private packages. Set `GITHUB_FETCH_DOCKER_METADATA=false` to skip Docker entirely, or `GITHUB_FETCH_PACKAGE_IMAGE_SIZE=false` for Dockerfile-only (no size). **Last used** comes from `pushed_at` / `updated_at` on the list. Branches and dependency workflow history are **not** fetched for live orgs. Tune `GITHUB_SCAN_REPO_DELAY_MS` on large orgs.

4. Or trigger via API:

   ```bash
   curl -X POST http://localhost:3000/api/scan \
     -H "Cookie: ghdash_session=..." 
   ```

   (You must be logged in; obtain the session cookie from the browser after login.)

### SAML SSO and 403 on repository listing

If **listing** org repositories returns **403**, the token usually needs **SSO authorization** for that organization (GitHub → **Settings** → **Developer settings** → your PAT → **Configure SSO** → Authorize). Fine-grained tokens need **Metadata: Read** (and org access) for `GET /orgs/{org}/repos`.

Large orgs issue **languages** plus Docker (Contents + up to a few Packages) calls per repository after listing; use `GITHUB_SCAN_REPO_DELAY_MS` (default 800ms) if GitHub returns abuse or secondary rate-limit errors.

The same scan logic is exposed for schedulers:

```bash
curl -H "x-cron-secret: $CRON_SECRET" "http://localhost:3000/api/cron/scan"
```

Set `CRON_SECRET` in `.env` and configure your cron job or GitHub Action to call this endpoint on a schedule.

## CI builds

`next build` does not require a live database: dashboard routes that use Prisma are marked `dynamic = "force-dynamic"`. You still need `DATABASE_URL` at **runtime** (`npm start` / hosting).

## Deploying on Vercel

This app is **Next.js** — Vercel must use the Next.js build pipeline, not a static “output folder” under `public`.

1. **Project → Settings → General**
   - **Framework Preset:** `Next.js` (not “Other”).
2. **Project → Settings → Build & Development Settings**
   - Turn **off** any override that sets **Output Directory** to `public` (or anything other than the default). For Next.js, leave **Output Directory** empty / default.
3. **Root Directory:** repository root (unless the app lives in a subfolder).
4. **Environment variables (required):** Vercel does **not** read your local `.env`. Open **Project → Settings → Environment Variables** and add at least:
   - **`DATABASE_URL`** — your hosted Postgres URL (e.g. Neon, Supabase, Railway). Enable it for **Production** (and **Preview** if you use preview deployments). Without this, Prisma fails at runtime with *“Environment variable not found: DATABASE_URL”*.
   - **`GITHUB_TOKEN`**, **`GITHUB_ORG`**, **`INTERNAL_DASHBOARD_PASSWORD`**, **`INTERNAL_SESSION_SECRET`** — see `.env.example` for the full list.
   After saving variables, run **Deployments → … → Redeploy** so new lambdas pick them up.
5. **Database schema:** from your machine (or CI), point `DATABASE_URL` at the **same** production database and run `npx prisma db push` (or migrate) once before using the app.

The repo includes `vercel.json` with `"framework": "nextjs"` so new imports pick up the correct preset. If you still see *“No Output Directory named public”*, the dashboard override above is almost always the cause.

## NPM scripts

| Script        | Description                          |
| ------------- | ------------------------------------ |
| `npm run dev` | Next.js dev server                   |
| `npm run build` | `prisma generate` + production build |
| `npm start`   | Start production server              |
| `npm run db:push` | `prisma db push` (dev schema sync) |
| `npm run db:seed` | Seed demo organization + repos   |
| `npm run db:studio` | Prisma Studio                    |

## Project layout (high level)

- `app/` — routes, layouts, API route handlers.
- `components/` — UI building blocks and dashboard widgets.
- `lib/` — config, Prisma client, auth helpers, dashboard data helpers.
- `services/` — GitHub client, branch/activity/Docker/technology/dependency/LOC services.
- `repositories/` — Prisma-backed query layer for organizations and repositories.
- `jobs/scan-orchestrator.ts` — cron-friendly scan entrypoint.
- `prisma/schema.prisma` — data model (`Organization`, `Repository`, `Branch`, `TechnologyProfile`, `DependencyFinding`, `DockerImageInfo`, `ActivityRecord`, `ScanRun`).

## Authentication note

The current auth model is a **deliberate placeholder**: password check + signed HTTP-only cookie. Replace with your IdP (OIDC/SAML) or session store before wide deployment. Rotate `INTERNAL_SESSION_SECRET` and `INTERNAL_DASHBOARD_PASSWORD` for any shared environment.

## License

Private / internal use — adjust per your organization.
