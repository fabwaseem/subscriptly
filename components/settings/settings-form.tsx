"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Bell, ChevronRight, Download, Settings } from "@/components/icons";
import { toast } from "sonner";
import { errorMessage } from "@/lib/error-messages";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { CardHeading, IconTile, SectionLabel } from "@/components/signature";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CURRENCIES, TIMEZONES } from "@/lib/constants";
import type { PreferencesInput } from "@/lib/validation";
import { updatePreferencesAction } from "@/app/app/settings/actions";

export function SettingsForm({ initial }: { initial: PreferencesInput }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [pending, startTransition] = useTransition();
  const [currency, setCurrency] = useState(initial.currency);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [theme, setThemeState] = useState<PreferencesInput["theme"]>(initial.theme);
  const [weeklySummaryEnabled, setWeeklySummaryEnabled] = useState(initial.weeklySummaryEnabled);
  const [emailNotifications, setEmailNotifications] = useState(initial.emailNotifications);
  const [renewalReminderDays, setRenewalReminderDays] = useState(initial.renewalReminderDays);
  const [trialReminderDays, setTrialReminderDays] = useState(initial.trialReminderDays);

  function save() {
    const payload: PreferencesInput = {
      currency,
      timezone,
      theme,
      weeklySummaryEnabled,
      emailNotifications,
      renewalReminderDays: Number.isFinite(renewalReminderDays) ? renewalReminderDays : 7,
      trialReminderDays: Number.isFinite(trialReminderDays) ? trialReminderDays : 3,
    };
    startTransition(async () => {
      try {
        await updatePreferencesAction(payload);
        // Apply the theme immediately as well as persisting it.
        setTheme(theme);
        toast.success("Settings saved");
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not save settings"));
      }
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardHeading
            icon={Settings}
            title="Preferences"
            description="Currency, timezone, appearance and reminder timing."
          />
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <SectionLabel>Regional & appearance</SectionLabel>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel>Currency</FieldLabel>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((code) => (
                      <SelectItem key={code} value={code}>{code}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Timezone</FieldLabel>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Theme</FieldLabel>
                <Select value={theme} onValueChange={(v) => setThemeState(v as PreferencesInput["theme"])}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <SectionLabel>Reminders</SectionLabel>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="renewal-days">Renewal reminder (days before charge)</FieldLabel>
                <Input
                  id="renewal-days"
                  type="number"
                  min={0}
                  max={60}
                  value={renewalReminderDays}
                  onChange={(e) => setRenewalReminderDays(e.target.valueAsNumber)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="trial-days">Trial reminder (days before trial ends)</FieldLabel>
                <Input
                  id="trial-days"
                  type="number"
                  min={0}
                  max={30}
                  value={trialReminderDays}
                  onChange={(e) => setTrialReminderDays(e.target.valueAsNumber)}
                />
              </Field>
            </div>

            <SectionLabel>Notifications</SectionLabel>
            <div className="space-y-3">
              <label className="flex items-center justify-between gap-4 rounded-xl border bg-muted/30 px-3.5 py-3 transition-colors hover:border-primary/30">
                <span>
                  <span className="block text-sm font-medium">Weekly summary</span>
                  <span className="block text-xs text-muted-foreground">Include a weekly digest in your in-app notifications.</span>
                </span>
                <Switch checked={weeklySummaryEnabled} onCheckedChange={setWeeklySummaryEnabled} />
              </label>
              <label className="flex items-center justify-between gap-4 rounded-xl border bg-muted/30 px-3.5 py-3 transition-colors hover:border-primary/30">
                <span>
                  <span className="block text-sm font-medium">Email notifications</span>
                  <span className="block text-xs text-muted-foreground">Allow reminder emails when email delivery is configured. In-app notifications are always on.</span>
                </span>
                <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
              </label>
            </div>

            <div>
              <Button onClick={save} disabled={pending}>
                {pending ? "Saving…" : "Save preferences"}
              </Button>
            </div>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading
            icon={Bell}
            title="Your alerts & data"
            description="Reminder timing is controlled above — these shortcuts take you to the alerts themselves and to your data export."
          />
        </CardHeader>
        <CardContent className="space-y-2.5">
          <Link
            href="/app/notifications"
            className="flex items-center gap-3.5 rounded-xl border bg-background px-4 py-3 transition-colors hover:border-primary/30 hover:bg-muted/30"
          >
            <IconTile icon={Bell} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Open notifications</span>
              <span className="block text-xs text-muted-foreground">
                Renewal reminders, trial endings and price changes.
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
          <Link
            href="/app/import-export"
            className="flex items-center gap-3.5 rounded-xl border bg-background px-4 py-3 transition-colors hover:border-primary/30 hover:bg-muted/30"
          >
            <IconTile icon={Download} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Download my data</span>
              <span className="block text-xs text-muted-foreground">
                Export everything, or restore from a backup file.
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
