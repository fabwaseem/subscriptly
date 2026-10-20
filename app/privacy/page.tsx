import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Badge } from "@/components/ui/badge";
import { getCurrentUser } from "@/lib/session";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "Draft privacy policy for Subscriptly — placeholder document, not legal advice.",
  path: "/privacy",
});

const SECTIONS = [
  {
    title: "1. What this draft covers",
    body: "This draft describes, in plain language, the categories of information Subscriptly is designed to handle and how that information is intended to be used. It is published so you can understand the product's approach to privacy before launch. It will be replaced by a reviewed policy before paid plans are generally available.",
  },
  {
    title: "2. Information you provide",
    body: "Account information (name, email address, and password hash via our authentication provider), subscription records you create (provider names, amounts, billing cycles, categories, payment-method labels, and notes), and any files you import. Subscriptly does not ask for, and you should not enter, full bank account numbers, card numbers, or bank login credentials.",
  },
  {
    title: "3. Information collected automatically",
    body: "Basic technical information needed to operate the service — such as device and browser type, pages visited, and diagnostic logs — and a small number of cookies required for sign-in sessions and theme preferences. Analytics, where used, are intended to be aggregated and product-focused.",
  },
  {
    title: "4. How information is used",
    body: "To provide the service (tracking, reminders, and analytics), to send transactional emails you expect (such as renewal reminders, password resets, and billing notices), to maintain security, and to improve the product. Subscription data you enter is used to operate your workspace — not to sell advertising profiles.",
  },
  {
    title: "5. Sharing",
    body: "We do not sell personal information. Information is shared only with service providers who process it on our behalf (for example, email delivery, hosting, and payment processing), under contractual obligations, and where required by law. Team workspaces share subscription records with the members you invite, according to the permissions you set.",
  },
  {
    title: "6. Retention and deletion",
    body: "You can export your subscription data at any time. If you delete your account, your personal data and subscription records are intended to be permanently deleted from active systems within a reasonable period, subject to limited retention required for billing records and legal compliance.",
  },
  {
    title: "7. Security",
    body: "Subscriptly is built with authenticated sessions, encrypted transport (HTTPS), and access controls so that one workspace cannot access another's data. No system is completely secure; if a breach affecting your data occurs, we intend to notify affected users in accordance with applicable law.",
  },
  {
    title: "8. Your choices",
    body: "You can update or delete subscription records at any time, adjust or disable reminder emails in Settings, export your data, and delete your account. Depending on where you live, you may have additional rights to access, correct, or restrict processing of your personal information.",
  },
  {
    title: "9. Changes and contact",
    body: "This draft will change as the product and its legal review progress. Material changes to a final policy will be communicated in advance where required. Privacy questions should be directed via the contact details provided in the final policy at launch.",
  },
];

export default async function PrivacyPage() {
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={Boolean(user)} />
      <main className="flex-1">
        <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <Badge variant="destructive" className="mb-4">
            DRAFT — placeholder document, not legal advice
          </Badge>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">Privacy Policy</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Draft last updated: October 20, 2026. This is a placeholder for product review and does
            not constitute legal advice or a binding privacy policy.
          </p>
          <div className="mt-6 rounded-xl border border-warning-border bg-warning-soft p-4 text-sm leading-relaxed">
            <strong>Please note:</strong> This page is a clearly labelled draft. Do not rely on it
            as a final legal document. A reviewed policy will be published before launch.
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
