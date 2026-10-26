import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/**
 * Server-side session helpers. The authenticated user is always derived from
 * the verified Better Auth session — client-supplied user IDs are never trusted.
 *
 * getCurrentUser is request-cached: the app layout and every page call
 * requireUser, and without the cache each call paid a full session lookup
 * (session row + user row) against the database. The cache collapses those
 * into one lookup per request — it never leaks across requests, and a
 * redirect still throws on every call since throws are not cached.
 */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
