"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellOff, Check, CheckCheck, Clock, Sparkles, Trash2, TrendingUp } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/app/notifications/actions";

export interface NotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string;
  subscriptionId: string | null;
  readAtISO: string | null;
  createdAtISO: string;
}

const KIND_META: Record<string, { label: string; icon: typeof Clock; className: string }> = {
  RENEWAL_REMINDER: { label: "Renewal", icon: Clock, className: "text-primary bg-primary/10" },
  TRIAL_EXPIRING: { label: "Trial ending", icon: Sparkles, className: "text-warning bg-warning-soft" },
  PRICE_INCREASE: { label: "Price increase", icon: TrendingUp, className: "text-destructive bg-destructive/10" },
  WEEKLY_SUMMARY: { label: "Summary", icon: BellOff, className: "text-muted-foreground bg-muted" },
};

function formatWhen(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function NotificationList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const unread = items.filter((i) => !i.readAtISO);
  const read = items.filter((i) => i.readAtISO);

  function run(action: () => Promise<void>, success: string) {
    startTransition(async () => {
      try {
        await action();
        toast.success(success);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Something went wrong — please try again."));
      }
    });
  }

  function renderItem(item: NotificationItem) {
    const meta = KIND_META[item.kind] ?? KIND_META.WEEKLY_SUMMARY;
    const Icon = meta.icon;
    const isUnread = !item.readAtISO;
    return (
      <Card key={item.id} className={isUnread ? "border-primary/30 shadow-card" : "opacity-80"}>
        <CardContent className="flex gap-4 pt-5">
          <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${meta.className}`}>
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium leading-tight">{item.title}</p>
              <Badge variant="secondary" className="font-normal">{meta.label}</Badge>
              {isUnread && <Badge>New</Badge>}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
            <p className="mt-1.5 text-xs text-muted-foreground">{formatWhen(item.createdAtISO)}</p>
            {item.subscriptionId && (
              <Link
                href={`/app/subscriptions/${item.subscriptionId}`}
                className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
              >
                View subscription →
              </Link>
            )}
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            {isUnread && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Mark as read"
                disabled={pending}
                onClick={() => run(() => markNotificationReadAction(item.id), "Marked as read")}
              >
                <Check className="size-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete notification"
              disabled={pending}
              onClick={() => run(() => deleteNotificationAction(item.id), "Notification deleted")}
            >
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="py-14 text-center">
          <span className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <BellOff className="size-8" />
          </span>
          <p className="font-display text-lg font-semibold">All caught up</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            In-app notifications appear here when a renewal, trial end, or price increase is coming up.
            No email is sent from this page.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {unread.length} unread · {read.length} read
        </p>
        {unread.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => run(markAllNotificationsReadAction, "All notifications marked as read")}
          >
            <CheckCheck className="mr-1 size-4" /> Mark all read
          </Button>
        )}
      </div>

      {unread.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Unread</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>
          {unread.map(renderItem)}
        </section>
      )}
      {read.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Read</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>
          {read.map(renderItem)}
        </section>
      )}
    </div>
  );
}
