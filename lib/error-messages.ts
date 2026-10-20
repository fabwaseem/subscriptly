/**
 * Turn anything a form or server action can throw into copy a person can
 * read. The rule for the whole app: the UI only ever shows a message written
 * for a user — never raw Zod issue JSON, never a Prisma code, never a
 * minified framework error, never a digest.
 *
 * - Errors our own services throw ("Payment method not found", "Backup file
 *   is not valid JSON", …) are already written for users and pass through.
 * - Zod failures become their issue messages ("Last 4 must be exactly 4
 *   digits"), whether they arrive as a live ZodError (client-side) or as a
 *   serialized issues payload (dev-mode server actions).
 * - Everything else — production server errors whose real message the
 *   framework hides ("An error occurred in the Server Components render…",
 *   "Minified React error #441", digests), Prisma internals, stack-shaped
 *   blobs — collapses to the caller's friendly fallback. The real error
 *   still logs server-side; it just never reaches the screen.
 */
export function errorMessage(
  error: unknown,
  fallback = "Something went wrong — please try again.",
): string {
  if (error == null) return fallback;

  // A live ZodError (or anything Zod-shaped) carries its issues directly.
  const issues = (error as { issues?: unknown }).issues;
  if (Array.isArray(issues) && issues.length > 0) {
    const parts = issues
      .map((issue) => (issue as { message?: unknown })?.message)
      .filter((m): m is string => typeof m === "string" && m.length > 0);
    if (parts.length > 0) return parts.join(" ");
  }

  const raw = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  const message = raw.trim();
  if (!message) return fallback;

  // Dev-mode server actions throw ZodErrors whose message is the issues JSON.
  if (message.startsWith("[")) {
    try {
      const parsed = JSON.parse(message) as { message?: unknown }[];
      const parts = parsed
        .map((issue) => issue?.message)
        .filter((m): m is string => typeof m === "string" && m.length > 0);
      if (parts.length > 0) return parts.join(" ");
    } catch {
      // Not JSON after all — fall through to the noise checks.
    }
    return fallback;
  }

  // Framework / infrastructure noise that must never reach the UI.
  if (
    message.includes("Minified React error") ||
    message.includes("An error occurred in the Server Components render") ||
    message.includes("digest") ||
    message.includes("PrismaClient") ||
    message.includes("Invalid `prisma") ||
    message.includes("⨯") ||
    /^P\d{4}$/.test(message) ||
    message.length > 240
  ) {
    return fallback;
  }

  return message;
}
