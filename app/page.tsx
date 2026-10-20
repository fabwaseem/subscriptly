import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Hero } from "@/components/marketing/hero";
import { Reveal } from "@/components/marketing/reveal";
import { FeatureGrid, SectionHeading } from "@/components/marketing/feature-grid";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { PricingTable } from "@/components/marketing/pricing-table";
import { FaqList } from "@/components/marketing/faq-list";
import { CtaSection } from "@/components/marketing/cta-section";

export const metadata: Metadata = pageMetadata({
  title: "Every subscription, under control",
  description:
    "Track every recurring subscription in one calm place — renewal reminders, spending analytics and price-increase alerts. Free for up to 10 subscriptions.",
  path: "/",
});

export default async function HomePage() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={isAuthenticated} />
      <main className="flex-1">
        <Hero isAuthenticated={isAuthenticated} />

        {/* Features */}
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Features"
            title="Built to end renewal surprises"
            description="Everything revolves around one job: making sure a recurring charge never catches you off guard — and that you can see, at a glance, whether it is still worth paying for."
          />
          <Reveal className="mt-12">
            <FeatureGrid />
          </Reveal>
          <div className="mt-10 text-center">
            <Button variant="ghost" asChild>
              <Link href="/features">
                Explore all features <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-border bg-muted/50">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading
              eyebrow="How it works"
              title="Set up once. Stay in control after."
              description="No bank connection, no lengthy onboarding. Add your subscriptions, choose your reminders, and let Subscriptly keep watch."
            />
            <Reveal className="mt-12">
              <HowItWorks />
            </Reveal>
          </div>
        </section>

        {/* Pricing teaser */}
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Pricing"
            title="Start free. Upgrade when it pays for itself."
            description="Free covers up to 10 subscriptions forever. Pro pays for itself the first time it catches a renewal you meant to cancel."
          />
          <Reveal className="mt-12">
            <PricingTable compact />
          </Reveal>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Need detail?{" "}
            <Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">
              See full pricing and plan comparison
            </Link>
          </p>
        </section>

        {/* FAQ teaser */}
        <section className="border-t border-border bg-muted/50">
          <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading
              eyebrow="Questions"
              title="Common questions, straight answers"
            />
            <Reveal className="mt-12">
              <FaqList limit={4} />
            </Reveal>
            <div className="mt-8 text-center">
              <Button variant="outline" asChild>
                <Link href="/faq">
                  View all FAQs <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <Reveal>
            <CtaSection isAuthenticated={isAuthenticated} />
          </Reveal>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
