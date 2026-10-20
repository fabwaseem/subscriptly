import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SectionHeading } from "@/components/marketing/feature-grid";
import { FaqList } from "@/components/marketing/faq-list";
import { CtaSection } from "@/components/marketing/cta-section";

export const metadata: Metadata = pageMetadata({
  title: "FAQ",
  description:
    "Frequently asked questions about Subscriptly: bank connections, reminders, pricing, multi-currency, and data export.",
  path: "/faq",
});

export default async function FaqPage() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={isAuthenticated} />
      <main className="flex-1">
        <section className="border-b">
          <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading
              align="left"
              eyebrow="FAQ"
              title="Questions, answered plainly"
              description="How Subscriptly works, what it costs, and what happens to your data. If something is missing, the in-app help centre covers the rest."
            />
            <div className="mt-10">
              <FaqList />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-xl border bg-muted/30 px-6 py-8 text-center sm:px-10">
            <h2 className="text-xl font-semibold tracking-tight">Still unsure whether it fits?</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              The Free plan is the fastest answer: add up to 10 subscriptions, keep the reminders,
              and see exactly what you spend. No card required.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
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

        <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
          <CtaSection isAuthenticated={isAuthenticated} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
