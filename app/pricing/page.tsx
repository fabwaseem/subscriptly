import type { Metadata } from "next";
import Link from "next/link";
import { Check, Minus } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SectionHeading } from "@/components/marketing/feature-grid";
import { PricingTable } from "@/components/marketing/pricing-table";
import { FaqList } from "@/components/marketing/faq-list";
import { CtaSection } from "@/components/marketing/cta-section";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Subscriptly pricing: Free for up to 10 subscriptions, Pro $6/mo or $60/yr, Team $12 per user/mo. Example launch pricing — cancel anytime, export your data whenever you like.",
};

const COMPARISON: { label: string; free: string | boolean; pro: string | boolean; team: string | boolean }[] = [
  { label: "Subscriptions tracked", free: "Up to 10", pro: "Unlimited", team: "Unlimited" },
  { label: "Renewal reminders", free: true, pro: true, team: true },
  { label: "Reminder windows", free: "7 days", pro: "7 / 3 / 1 day, custom", team: "7 / 3 / 1 day, custom" },
  { label: "Spending analytics", free: "Monthly total", pro: "Full breakdowns & trends", team: "Full + team view" },
  { label: "Price-increase alerts", free: false, pro: true, team: true },
  { label: "Savings Assistant", free: false, pro: true, team: true },
  { label: "Currencies", free: "1", pro: "30+", team: "30+" },
  { label: "CSV import & export", free: true, pro: true, team: true },
  { label: "Shared workspace", free: false, pro: false, team: true },
  { label: "Support", free: "Help centre", pro: "Priority email", team: "Priority email" },
];

function CellValue({ value }: { value: string | boolean }) {
  if (value === true) return <Check className="size-4 text-primary" aria-label="Included" />;
  if (value === false) return <Minus className="size-4 text-muted-foreground" aria-label="Not included" />;
  return <span className="text-sm">{value}</span>;
}

export default async function PricingPage() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={isAuthenticated} />
      <main className="flex-1">
        <section className="border-b">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading
              eyebrow="Pricing"
              title="Simple pricing that pays for itself"
              description="Start free with up to 10 subscriptions. Upgrade to Pro for unlimited tracking, alerts, and analytics — or bring your whole team. All prices are example launch pricing in USD."
            />
            <div className="mt-12">
              <PricingTable />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Compare" title="Plan comparison" />
          <Card className="mt-10 overflow-hidden">
            <CardHeader className="sr-only">
              <CardTitle>Plan comparison</CardTitle>
              <CardDescription>What is included in Free, Pro, and Team.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-44 pl-5">Feature</TableHead>
                      <TableHead>Free</TableHead>
                      <TableHead>Pro</TableHead>
                      <TableHead className="pr-5">Team</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {COMPARISON.map((row) => (
                      <TableRow key={row.label}>
                        <TableCell className="pl-5 font-medium">{row.label}</TableCell>
                        <TableCell><CellValue value={row.free} /></TableCell>
                        <TableCell><CellValue value={row.pro} /></TableCell>
                        <TableCell className="pr-5"><CellValue value={row.team} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Annual billing: Pro is $60/year ($5/mo equivalent). Team annual is billed per user.
            Prices are example launch pricing and confirmed at checkout before you pay.
          </p>
        </section>

        <section className="border-t bg-muted/30">
          <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
            <SectionHeading eyebrow="Billing questions" title="Before you decide" />
            <div className="mt-10">
              <FaqList limit={4} />
            </div>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              More questions? See the{" "}
              <Link href="/faq" className="font-medium text-primary underline-offset-4 hover:underline">
                full FAQ
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <CtaSection isAuthenticated={isAuthenticated} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
