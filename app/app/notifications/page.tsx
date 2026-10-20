import { Bell } from "@/components/icons";
import { NotificationList } from "@/components/notifications/notification-list";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/session";
import * as notifications from "@/lib/services/notifications";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  // (Re)generate on page load — idempotent, so repeat visits are cheap no-ops.
  await notifications.ensureNotifications(user.id);
  const rows = await notifications.listNotifications(user.id);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        icon={Bell}
        title="Notifications"
        description="Renewal reminders, trial endings, and price increases — generated in-app from your subscriptions and your reminder settings. In-app only; nothing here sends email."
      />
      <NotificationList
        items={rows.map((n) => ({
          id: n.id,
          kind: n.kind,
          title: n.title,
          body: n.body,
          subscriptionId: n.subscriptionId,
          readAtISO: n.readAt?.toISOString() ?? null,
          createdAtISO: n.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
