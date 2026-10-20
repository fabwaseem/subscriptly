import { format } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { DangerZone } from "@/components/settings/danger-zone";
import { SettingsForm } from "@/components/settings/settings-form";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getPreferences } from "@/lib/services/preferences";

export const metadata = { title: "Settings" };

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default async function SettingsPage() {
  const user = await requireUser();
  const [prefs, record] = await Promise.all([
    getPreferences(user.id),
    prisma.user.findUnique({ where: { id: user.id }, select: { createdAt: true } }),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Your profile, preferences and account controls.</p>
      </div>

      <Card>
        <CardContent className="flex items-center gap-4 pt-5">
          <Avatar className="size-12">
            <AvatarFallback className="bg-primary/15 text-primary font-semibold">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            {record?.createdAt && (
              <p className="text-xs text-muted-foreground">
                Member since {format(record.createdAt, "MMMM d, yyyy")}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <SettingsForm
        initial={{
          currency: prefs.currency,
          timezone: prefs.timezone,
          theme: (prefs.theme === "light" || prefs.theme === "dark" || prefs.theme === "system"
            ? prefs.theme
            : "system") as "light" | "dark" | "system",
          weeklySummaryEnabled: prefs.weeklySummaryEnabled,
          emailNotifications: prefs.emailNotifications,
          renewalReminderDays: prefs.renewalReminderDays,
          trialReminderDays: prefs.trialReminderDays,
        }}
      />

      <DangerZone />
    </div>
  );
}
