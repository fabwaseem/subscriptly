# Subscriptly

**Every subscription, under control.** Subscriptly is a subscription-management and
recurring-expense tracker: it normalizes weekly/monthly/quarterly/yearly/custom billing
into comparable monthly & yearly costs, projects upcoming renewals, records actual
charges and price changes, and surfaces rules-based savings opportunities — with
multi-currency awareness and strict per-user data isolation.

## Stack

- **Next.js 16** (App Router, React Server Components) + **React 19** + **TypeScript** (strict)
- **Tailwind CSS 4** + **shadcn/ui** (radix-nova) with a custom violet theme, light & dark
- **PostgreSQL 16** + **Prisma 7** (driver-adapter client)
- **Better Auth** — email/password, email verification, password reset, optional GitHub/Google OAuth
- **Billing engine** — a standalone, zero-dependency module (`lib/billing`) with month-end
  clamping (Jan 31 → Feb 28, leap years correct); 51 unit tests
- React Hook Form + Zod, TanStack Query, Recharts, Sonner, date-fns, Lucide, Motion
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

Demo account (seed only, clearly demo data): `demo@subscriptly.app` / `demo-password-123`.

### Email

Email verification and password reset need an email provider. Set `RESEND_API_KEY`
(Resend) and `EMAIL_FROM` in `.env`. **Without a provider key, no email is sent** —
verification/reset links are printed to the server console for local development,
and the UI says so.

### OAuth (optional)

Set `GITHUB_CLIENT_ID/SECRET` and/or `GOOGLE_CLIENT_ID/SECRET`; the providers are
enabled automatically when both values are present. Callback URL:
`<BETTER_AUTH_URL>/api/auth/callback/<provider>`.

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

## How it works

- **Money** is stored as integer minor units + an ISO currency code. No floats.
- **Recurrence** is stored explicitly: `intervalCount × intervalUnit` (week/month/
  quarter/year) anchored at a known billing date. The billing engine derives every
  future date from the anchor, clamping to the target month's last day.
- **Totals never mix currencies** (no FX rates are fabricated): dashboards headline
  the user's preferred currency and report other currencies separately.
- **Ownership**: every user-owned row carries `userId`; all services scope queries
  by the session-derived user id. Client-supplied ids are never trusted.
- **Savings assistant** is rules-based (high cost, trials ending, duplicate
  categories, annual-billing estimate, price increases). Every estimate shows its
  calculation and assumptions.
- **Notifications** are generated in-app from renewals, trials and price changes
  (idempotent via dedupe keys). A cron endpoint (`GET /api/cron/generate-notifications`,
  protected by `CRON_SECRET` in production) can regenerate them on a schedule.

## Deployment notes

- Set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (public URL),
  `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`.
- Run `npx prisma migrate deploy` in your release step.
- Build with `npm run build`, serve with `npm run start` (or any Next.js host).
- The app is a single Node service + PostgreSQL; no other infrastructure required.

## Project layout

```
app/                Next.js routes (marketing, auth, /app shell, API)
components/         UI: shadcn primitives (ui/) + feature components
lib/                db, env, auth, billing engine + adapter, money, constants
lib/services/       server-side business services (ownership enforced here)
prisma/             schema, migrations, seed
tests/              Vitest suites
```

See `DECISIONS.md` for significant implementation choices.
