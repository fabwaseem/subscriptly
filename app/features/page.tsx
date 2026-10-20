import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { FeatureGrid, SectionHeading } from "@/components/marketing/feature-grid";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { CtaSection } from "@/components/marketing/cta-section";
import { FEATURES } from "@/components/marketing/data";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Renewal reminders, spending analytics, a rules-based savings assistant, price-increase alerts, multi-currency support, and import/export — everything Subscriptly does to keep subscriptions under control.",
};

const DEEP_DIVES = [
  {
    title: "Reminders that respect your time",
    body: "A reminder is only useful if it arrives early enough to act on and rarely enough not to be ignored. Subscriptly lets you set a default window and override it per subscription — generous for annual contracts you might renegotiate, tighter for monthly trials. The monthly digest rolls everything into one calm summary instead of a stream of pings.",
    points: ["Per-subscription reminder windows", "Email and in-app delivery", "Monthly digest, not daily noise", "Trial-ending alerts included"],
  },
  {
    title: "Analytics you can read in 30 seconds",
    body: "Totals are not insight. Subscriptly breaks spend down by category, provider, and payment method, shows the trend over time, and forecasts your next 12 months from your actual billing cycles — including annual charges that monthly views tend to hide.",
    points: ["Category and provider breakdowns", "12-month forecast from real cycles", "Annual charges annualised correctly", "Compare month-over-month in one view"],
  },
  {
    title: "Savings suggestions you can verify",
    body: "The Savings Assistant uses transparent rules, not opaque scoring. If it suggests switching to annual billing, it shows the maths. If it flags a possible duplicate, it shows both subscriptions side by side. You always make the final call — Subscriptly never cancels anything on your behalf.",
    points: ["Duplicate and overlap detection", "Annual vs monthly cost comparison", "Unused-subscription nudges", "Every suggestion shows its reasoning"],
  },
];

export default async function FeaturesPage() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={isAuthenticated} />
      <main className="flex-1">
        <section className="border-b">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading
              align="left"
              eyebrow="Features"
              title="Everything you need to stay ahead of every renewal"
              description="Subscriptly is deliberately focused: track recurring spend well, warn you in time, and help you spend less on the things you no longer need. Nothing more, nothing distracting."
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild>
                <Link href={isAuthenticated ? "/app" : "/signup"}>
                  {isAuthenticated ? "Open dashboard" : "Start free"}
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/pricing">See pricing</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <FeatureGrid />
        </section>

        <section className="border-y border-border bg-muted/50">
          <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
            <SectionHeading
              align="left"
              eyebrow="In detail"
              title="How the core features actually work"
            />
            <div className="mt-8 grid gap-4 lg:grid-cols-3">
              {DEEP_DIVES.map((dive) => (
                <Card key={dive.title} className="h-full">
                  <CardHeader>
                    <CardTitle className="font-display">{dive.title}</CardTitle>
                    <CardDescription className="leading-relaxed">{dive.body}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {dive.points.map((point) => (
                        <li key={point} className="flex items-start gap-2 text-sm">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              All six core capabilities — {FEATURES.map((f) => f.title.toLowerCase()).join(", ")} —
              are included in every workspace. Pro unlocks unlimited subscriptions, advanced
              analytics depth, and multi-currency; Free includes the full reminder engine for up
              to 10 subscriptions.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="How it works"
            title="From scattered charges to a single list in minutes"
          />
          <div className="mt-10">
            <HowItWorks />
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
          <CtaSection isAuthenticated={isAuthenticated} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
