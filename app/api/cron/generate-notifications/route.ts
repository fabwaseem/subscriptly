import { NextResponse } from "next/server";
import { generateNotificationsForAllUsers } from "@/lib/services/notifications";

/**
 * Cron: generate in-app notifications for all users.
 *
 * Usage (e.g. Vercel Cron, crontab, or any scheduler):
 *   GET /api/cron/generate-notifications
 *   Authorization: Bearer <CRON_SECRET>
 *
 * Auth: when CRON_SECRET is set, the `authorization: Bearer <secret>` header
 * must match or the request is rejected with 401. When CRON_SECRET is unset,
 * the route is only available outside production (local development) — in
 * production without a secret it also returns 401, so notifications can never
 * be triggered by an unauthenticated public request in prod.
 *
 * Generation is idempotent (dedupe keys), so running this more often than
 * needed is safe. It creates in-app notifications only; it never sends email.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = request.headers.get("authorization");
    if (header !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured" },
      { status: 401 },
    );
  }

  const result = await generateNotificationsForAllUsers();
  return NextResponse.json({
    ok: true,
    users: result.users,
    created: result.created,
    skipped: result.skipped,
    generatedAt: new Date().toISOString(),
  });
}
