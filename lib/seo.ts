import type { Metadata } from "next";

/** Canonical site origin — every absolute SEO URL derives from this. */
export const SITE_URL = "https://subscriptly.fabwaseem.com";
export const SITE_NAME = "Subscriptly";

export const ROOT_DESCRIPTION =
  "Subscriptly tracks your recurring subscriptions and expenses: renewal reminders, spending analytics and price-increase alerts.";

export const OG_IMAGE = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "Subscriptly — Every subscription, under control",
} as const;

/**
 * Per-page metadata for the public marketing routes: unique title and
 * description, a canonical URL, and matching OpenGraph / Twitter cards.
 * The document title picks up the root layout's "%s · Subscriptly"
 * template; the social titles spell it out in full.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const socialTitle = `${title} · ${SITE_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

/**
 * Structured data for the site: WebSite + Organization + the app itself.
 * The offers mirror the /pricing page exactly (Free $0, Pro $6/mo or
 * $60/yr, Team $12 per user/mo) — change them together.
 */
export const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: ROOT_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web",
      description:
        "Track every recurring subscription in one calm place — renewal reminders, spending analytics, price-increase alerts, one-time payments, and AI-agent access over MCP and a REST API. No bank login required.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "USD",
          description: "Up to 10 subscriptions, renewal reminders and CSV import & export.",
        },
        {
          "@type": "Offer",
          name: "Pro",
          price: "6",
          priceCurrency: "USD",
          description: "Per month billed monthly, or $60 per year billed annually.",
        },
        {
          "@type": "Offer",
          name: "Team",
          price: "12",
          priceCurrency: "USD",
          description: "Per user per month.",
        },
      ],
    },
  ],
} as const;
