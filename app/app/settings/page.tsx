import { format } from "date-fns";
import { Settings } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { ApiKeysSection } from "@/components/settings/api-keys-section";
import { DangerZone } from "@/components/settings/danger-zone";
import { SettingsForm } from "@/components/settings/settings-form";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { listApiKeys } from "@/lib/services/api-keys";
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
  const [prefs, record, apiKeyRows] = await Promise.all([
    getPreferences(user.id),
    prisma.user.findUnique({ where: { id: user.id }, select: { createdAt: true } }),
    listApiKeys(user.id),
  ]);
  const apiKeys = apiKeyRows.map((key) => ({
    id: key.id,
    name: key.name,
    keyPrefix: key.keyPrefix,
    lastUsedAt: key.lastUsedAt ? key.lastUsedAt.toISOString() : null,
    revokedAt: key.revokedAt ? key.revokedAt.toISOString() : null,
    createdAt: key.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <PageHeader icon={Settings} title="Settings" description="Your profile, preferences and account controls." />

      <Card className="overflow-hidden">
        <CardContent className="relative flex flex-wrap items-center gap-4 pt-5">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,var(--primary)_0%,transparent_55%)] opacity-[0.07]"
          />
          <Avatar className="relative size-14 ring-2 ring-primary/25">
            <AvatarFallback className="bg-primary font-display text-lg font-semibold text-primary-foreground">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="relative min-w-0 flex-1">
            <p className="truncate font-display text-lg font-semibold tracking-[-0.01em]">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          {record?.createdAt && (
            <span className="relative shrink-0 rounded-full border border-primary/25 bg-primary/[0.06] px-3 py-1 text-xs font-medium text-primary">
              Member since {format(record.createdAt, "MMMM yyyy")}
            </span>
          )}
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

      <ApiKeysSection
        initialKeys={apiKeys}
        mcpUrl={`${env.NEXT_PUBLIC_APP_URL}/mcp`}
        openApiUrl={`${env.NEXT_PUBLIC_APP_URL}/api/openapi.json`}
      />

      <DangerZone />
    </div>
  );
}
