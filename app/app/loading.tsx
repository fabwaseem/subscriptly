/**
 * Instant feedback while an /app page renders on the server. Without this,
 * App Router keeps the previous page on screen with no indication that a
 * navigation is in flight — which is a large part of why the app "feels"
 * slow even when the server responds in under a second.
 */
export default function AppLoading() {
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
