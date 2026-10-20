# Decision log — Subscriptly

Significant choices made during the build, newest first.

- **Visual redesign — "editorial fintech" (Oct 2026).** Warm paper `#FAF9F6`, ink `#16150F`, one money-green accent `#0C7A43` (dark theme: deep ink `#12110D`, green lifted to `#3DBE7C`); the old violet/shadcn palette is gone everywhere. Sans-serif only: Outfit (display/headings) + Inter (body/UI), tabular numerals for money. Icons are Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`, standard outline style, normal sizes) exposed through a name-compatible shim at `components/icons.tsx`, so existing `size-*` utility classes keep working; Lucide is kept only if a concept has no Hugeicons equivalent.
- **Shape system.** Radius base lowered to 9px so `rounded-2xl` lands at ~16px on cards; cards use 1px hairline borders (`#E7E3D9`) plus a soft layered shadow on raised surfaces only. Charts use the green/amber/warm-gray palette via the `--chart-*` tokens; category colors in `lib/constants.ts` were re-picked to match.

- **Cache Components disabled.** create-next-app's Next 16 template ships
  `cacheComponents: true`, which forces Suspense/`use cache` plumbing for any
  route touching request data. For an auth-gated SaaS whose pages all derive
  from the session, routes are dynamic by design — `next.config.ts` sets
  `cacheComponents: false` deliberately.
- **Client/server module boundary for import helpers.** The CSV wizard (client)
  needs only field definitions + column mapping; those live in
  `lib/import-fields.ts` (zero imports). The DB-backed `lib/services/import-export.ts`
  imports and re-exports them, so server code keeps one API and the browser
  bundle never pulls in Prisma/`pg`.
- **Environment note (corrupt SWC).** This build machine's first scaffold install
  was interrupted mid-download, leaving a truncated `@next/swc` native binary
  (14 MB vs ~100 MB) that crashed every build with SIGBUS. A full clean
  `node_modules` reinstall fixed it; worth remembering before suspecting code.

- **Prisma 7 + driver adapter.** Prisma 7's client requires a driver adapter, so the
  app uses `@prisma/adapter-pg` with the client generated to `lib/generated/prisma`.
  The schema keeps Better Auth's CLI-generated model shape verbatim so the adapter
  mapping stays conventional. App model IDs use `uuid(7)` (Prisma 7 removed `cuid()`).
  Install quirk: this environment's Node fetch resets on the Prisma binary CDN, so
  the schema-engine binary was downloaded with curl and placed in
  `node_modules/@prisma/engines/` (documented in the build report).
- **Billing anchor semantics.** `Subscription.billingAnchor` is *a known billing
  date* (typically the next one when the user adds the subscription). All future
  dates derive from it via the standalone billing engine; past months' trend uses
  recorded `Charge` rows (actuals), never back-projections.
- **Billing engine as a separate module.** All date/money math lives in
  `lib/billing/index.ts` (zero deps, UTC, integer minor units, month-end clamping,
  per-year occurrences = 365/count days, 52/count weeks, 12/count months, 1/count
  years, one final rounding). `lib/billing-adapter.ts` maps Prisma recurrence
  (incl. QUARTER → 3×month) onto it. Nothing else in the app reimplements billing math.
- **No FX conversion.** Mixed-currency accounts get per-currency totals with the
  user's preferred currency as headline. Inventing exchange rates would produce
  wrong numbers; separating them is honest and simple.
- **Better Auth email verification required.** Sign-in is blocked until the email is
  verified (spec requirement). Email goes through Resend's REST API when
  `RESEND_API_KEY` is set; otherwise links are logged to the server console and the
  UI says emails are not sent. Demo seed creates a pre-verified demo user.
- **shadcn v4 registry reality.** The current shadcn CLI installs the unified
  `radix-ui` package and `field` instead of the retired `form` component; forms are
  built with React Hook Form + `Field`/`FieldLabel`/`FieldError`. `@hookform/resolvers`
  is pinned to v3 for a clean peer tree (v6 requires effect@4 optional peers that
  conflict with @typeschema).
- **Notifications generated, not scheduled.** In-app notifications are generated
  idempotently from renewals/trials/price history (dedupe keys + unique constraint)
  when the notifications page loads and via a secret-guarded cron endpoint. No
  background worker is bundled; wiring the endpoint to Vercel Cron or a system timer
  is a deployment choice.
- **Next.js `proxy.ts`.** Next 16 renamed middleware to proxy. It only checks for
  the session cookie's presence for fast redirects; every page/action still verifies
  the session server-side via `lib/session.ts`.
- **Demo data is seed-only.** The demo account and its subscriptions exist only when
  `npm run db:seed` is run locally; nothing demo-related ships in app code paths
  except a clearly-labeled demo hint on the dev login screen.
