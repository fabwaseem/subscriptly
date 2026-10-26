/**
 * Skeleton for a genuinely unloaded /app page (first visit in the session,
 * or cache expired). This is rendered by the client pages themselves while
 * their TanStack Query fetch is pending.
 *
 * There is deliberately NO app/app/loading.tsx route boundary anymore: the
 * boundary flashed this skeleton on EVERY client navigation — including
 * returns to a page whose data was already cached — which read as "the
 * skeleton keeps coming back". Without it, App Router keeps the previous
 * page on screen until the new route is ready (with the top loader as the
 * in-flight indicator), and a cached page swaps in with no skeleton at all.
 */
export function AppPageSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="h-56 animate-pulse rounded-3xl border border-border bg-card sm:h-64" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-32 animate-pulse rounded-3xl border border-border bg-card" />
        <div className="h-32 animate-pulse rounded-3xl border border-border bg-card" />
        <div className="h-32 animate-pulse rounded-3xl border border-border bg-card" />
      </div>
      <div className="h-48 animate-pulse rounded-3xl border border-border bg-card" />
    </div>
  );
}
