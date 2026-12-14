# Subscriptly

**Every subscription, under control.** Subscriptly is a subscription-management and
recurring-expense tracker: it normalizes weekly/monthly/quarterly/yearly/custom billing
into comparable monthly & yearly costs, projects upcoming renewals, records actual
charges and price changes — with multi-currency awareness and strict per-user
data isolation.

**Live demo:** [subscriptly-lac.vercel.app](https://subscriptly-lac.vercel.app) · Agent guide: [/agents](https://subscriptly-lac.vercel.app/agents)

## Features

- **Subscription tracking** — every recurring charge in one place, with categories,
  payment methods, notes, tags, archive/cancel history and duplicates detection.
- **Renewal calendar & reminders** — a calendar of what's due next, per-subscription
  reminder windows, trial-ending alerts and price-increase alerts.
- **Analytics** — spending by category, provider and payment method, trends over time,
  and a 12-month forecast built from real billing cycles.
- **One-time payments** — log single purchases alongside subscriptions, with monthly
  and all-time totals, and convert a payment into a subscription in one step.
- **Import & export** — CSV import/export and a full JSON backup of your data.
- **AI-agent access** — connect your own agent (Claude, ChatGPT, Cursor…) with a
  per-user API key: a remote MCP server, a REST API, and every agent change written
  to your activity log. See the public guide at `/agents`.
- **No bank login, ever** — you enter subscriptions yourself; Subscriptly stores
  payment-method labels (brand + last 4 digits), never real card numbers.

## Stack

- **Next.js 16** (App Router, React Server Components) + **React 19** + **TypeScript** (strict)
- **Tailwind CSS 4** + shadcn/ui primitives with a custom signature design system —
  warm paper `#FAF9F6`, ink `#16150F`, money green `#0C7A43`; Outfit display + Inter body;
  light & dark themes
- **PostgreSQL 16** + **Prisma 7** (driver-adapter client)
- **Better Auth** — email/password, mandatory email verification, password reset,
  optional GitHub/Google OAuth
- **Billing engine** — a standalone, zero-dependency module (`lib/billing`) with month-end
  clamping (Jan 31 → Feb 28, leap years correct); 51 unit tests
- **Agent surface** — `@modelcontextprotocol/sdk` (Streamable HTTP MCP at `/mcp`),
  REST under `/api/v1`, hand-maintained OpenAPI 3.1 at `/api/openapi.json`
- React Hook Form + Zod, TanStack Query, Recharts, Sonner, date-fns, Hugeicons, Motion
- **Vitest** for unit/integration tests, **GitHub Actions** CI

## Quick start

### Prerequisites

- Node.js 24+ and npm
- PostgreSQL 14+ running locally (or any reachable Postgres)

### Setup

```bash
git clone <your-repo-url> subscriptly
cd subscriptly
npm install

cp .env.example .env
# Edit .env: set DATABASE_URL and BETTER_AUTH_SECRET (openssl rand -hex 32)

npx prisma migrate dev   # creates the schema
npm run db:seed          # optional: demo account with sample data
npm run dev              # http://localhost:3000
```

Demo account (**development only** — seeded sample data; the production deployment
is not seeded): `demo@subscriptly.app` / `demo-password-123`.

### Email

Email verification and password reset need an email provider. Set `RESEND_API_KEY`
(Resend) and `EMAIL_FROM` in `.env`. **Without a provider key, no email is sent** —
verification/reset links are printed to the server console for local development,
and the UI says so.

### OAuth (optional)

Set `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` and/or
`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`; the providers are enabled automatically
when both values are present. Callback URL:
`<BETTER_AUTH_URL>/api/auth/callback/<provider>`.

### Environment variables

Names only — see `.env.example` for the full list with placeholders.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Session/token signing secret |
| `BETTER_AUTH_URL` | Public base URL of the app (auth callbacks) |
| `NEXT_PUBLIC_APP_URL` | Public base URL used in links/emails |
| `RESEND_API_KEY`, `EMAIL_FROM` | Transactional email (optional locally) |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | GitHub OAuth (optional) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth (optional) |
| `CRON_SECRET` | Protects the notification cron endpoint |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest suite |
| `npm run db:migrate` | Create/apply a migration |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:seed` | Seed the demo account |
| `node scripts/gen-icons.mjs` | Regenerate favicons, app icons and the OG image |

## Testing

```bash
npm run test
```

The Vitest suite (129 tests across 11 files) covers the billing engine, money
handling, CSV import, notifications, preferences, one-time payments, the agent
(MCP/REST) surface, and — critically — cross-user data isolation. GitHub Actions
runs lint, typecheck, the suite against a real PostgreSQL 16 service, and a
production build on every push to `main`.

Browser end-to-end tests (Playwright) are **not** part of this repo yet: flows are
verified against the deployed app instead. Treat any claim of a passing Playwright
run with suspicion until the suite actually lands.

## How it works

- **Money** is stored as integer minor units + an ISO currency code. No floats.
- **Recurrence** is stored explicitly: `intervalCount × intervalUnit` (week/month/
  quarter/year) anchored at a known billing date. The billing engine derives every
  future date from the anchor, clamping to the target month's last day.
- **Totals never mix currencies** (no FX rates are fabricated): dashboards headline
  the user's preferred currency and report other currencies separately.
- **Ownership**: every user-owned row carries `userId`; all services scope queries
  by the session-derived user id. Client-supplied ids are never trusted. API keys
  are stored as SHA-256 hashes; the full key is shown once, at creation.
- **Notifications** are generated in-app from renewals, trials and price changes
  (idempotent via dedupe keys). A cron endpoint (`GET /api/cron/generate-notifications`,
  protected by `CRON_SECRET` in production) can regenerate them on a schedule.

## Deployment

The app runs on Vercel (`vercel.json` runs `prisma migrate deploy` before the build and schedules the daily notification cron). It also runs anywhere Docker does, from the repo's multi-stage `Dockerfile` (Node 24, Prisma generate and build, migrations applied on container start).

- Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (public URL),
  `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`.
- Run `npx prisma migrate deploy` in your release step (the Docker image does
  this on start).
- The app is a single Node service + PostgreSQL; no other infrastructure required.

## Project layout

```
app/                Next.js routes (marketing, auth, /app shell, API, /mcp)
components/         UI: shadcn primitives (ui/) + signature feature components
lib/                db, env, auth, billing engine + adapter, money, SEO, constants
lib/services/       server-side business services (ownership enforced here)
prisma/             schema, migrations, seed
scripts/            build-time asset generation (brand icons, OG image)
tests/              Vitest suites
```

See `DECISIONS.md` for significant implementation choices.

## License

[MIT](LICENSE)

## Author

Built by [Waseem Anjum](https://fabwaseem.com).
