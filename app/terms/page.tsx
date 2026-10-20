import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Draft terms of service for Subscriptly — placeholder document, not legal advice.",
};

const SECTIONS = [
  {
    title: "1. About these draft terms",
    body: "These draft terms outline how Subscriptly is intended to operate as a subscription-tracking service. They are published for transparency during development and will be replaced by reviewed, binding terms before general availability. Nothing on this page is legal advice.",
  },
  {
    title: "2. The service",
    body: "Subscriptly helps you record recurring subscriptions, receive renewal reminders, view spending analytics, and review rules-based savings suggestions. Subscriptly does not purchase, cancel, or manage subscriptions with third-party providers on your behalf, and it does not provide financial advice. Any decision to keep, cancel, or change a subscription remains yours.",
  },
  {
    title: "3. Accounts",
    body: "You are responsible for the accuracy of the subscription information you enter, for keeping your account credentials secure, and for activity under your account. You must be legally able to enter into a contract in your jurisdiction to use paid plans.",
  },
  {
    title: "4. Plans and billing",
    body: "Free, Pro, and Team plans are described on the Pricing page. Prices shown are example launch pricing in USD and will be confirmed at checkout. Paid plans, once live, will bill in advance for the chosen period. You may cancel at any time; cancellation takes effect at the end of the current billing period unless stated otherwise at checkout. Fees already paid are handled as described at checkout and in the final terms.",
  },
  {
    title: "5. Your data and content",
    body: "You retain ownership of the subscription data you enter. You grant Subscriptly a limited licence to store, process, and display that data solely to provide the service to you (and, for Team workspaces, to members you invite). You may export your data at any time and delete your account when you wish.",
  },
  {
    title: "6. Acceptable use",
    body: "You agree not to misuse the service — including attempting to access another user's workspace, interfering with the service's operation, uploading unlawful content, or using the service to collect another person's credentials or payment details. We may suspend accounts that violate these expectations, with notice where reasonable.",
  },
  {
    title: "7. Availability and changes",
    body: "We aim to keep Subscriptly available and accurate, but reminders and analytics depend on the data you enter, including amounts and renewal dates. We may update features, pricing for future periods, and these terms as the product evolves, with notice of material changes as described in the final terms.",
  },
  {
    title: "8. Liability (draft summary)",
    body: "This draft intentionally does not attempt to state a complete liability framework. The final terms will address warranties, limitations of liability, and governing law following legal review. In the meantime, treat Subscriptly's reminders and suggestions as aids to your own review — always confirm amounts and dates with the provider billing you.",
  },
  {
    title: "9. Contact",
    body: "Questions about these draft terms should be directed via the contact details provided in the final terms at launch. Use of the pre-launch service is at the discretion of the operator and may be limited to invited or early users.",
  },
];

export default async function TermsPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={Boolean(user)} />
      <main className="flex-1">
        <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Badge variant="destructive" className="mb-4">
            DRAFT — placeholder document, not legal advice
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Terms of Service</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Draft last updated: October 20, 2026. This is a placeholder for product review and does
            not constitute legal advice or binding terms.
          </p>
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>Please note:</strong> This page is a clearly labelled draft. Do not rely on it
            as a final legal document. Reviewed terms will be published before launch.
          </div>
          <div className="mt-10 space-y-8">
            {SECTIONS.map((section) => (
              <section key={section.title}>
                <h2 className="text-lg font-semibold tracking-tight">{section.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
