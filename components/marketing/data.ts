import {
  Bell,
  ChartLine,
  Globe,
  PiggyBank,
  TrendingUp,
  FileSpreadsheet,
  type AppIcon,
} from "@/components/icons";

export type Feature = {
  icon: AppIcon;
  title: string;
  description: string;
  detail: string;
};

export const FEATURES: Feature[] = [
  {
    icon: Bell,
    title: "Renewal reminders",
    description:
      "Never get caught by a silent renewal again. Subscriptly nudges you before every charge — by email, in-app, or both — with enough time to cancel, downgrade, or renegotiate.",
    detail: "7-day, 3-day, and day-of alerts you can tune per subscription.",
  },
  {
    icon: ChartLine,
    title: "Spending analytics",
    description:
      "See exactly where recurring money goes. Monthly totals, category breakdowns, and trend lines turn a scattered list of charges into a budget you can actually act on.",
    detail: "Category, provider, and payment-method views included.",
  },
  {
    icon: PiggyBank,
    title: "Savings assistant",
    description:
      "A rules-based assistant that flags duplicates, unused trials, and cheaper alternatives. No hype, no AI guesswork — just clear, explainable suggestions you approve.",
    detail: "Duplicate detection and annual-plan savings estimates.",
  },
  {
    icon: TrendingUp,
    title: "Price-increase alerts",
    description:
      "When a provider quietly raises a price, Subscriptly notices. You get an alert with the old price, the new price, and the yearly impact — before the next bill lands.",
    detail: "History kept for every subscription, so nothing slips past.",
  },
  {
    icon: Globe,
    title: "Multi-currency",
    description:
      "Subscriptions in dollars, euros, pounds, and rupees, all normalised into one total. Live conversion rates keep your monthly figure honest, wherever you pay from.",
    detail: "30+ currencies with your home currency as the anchor.",
  },
  {
    icon: FileSpreadsheet,
    title: "Import & export",
    description:
      "Bring your history with you. Import from CSV or a spreadsheet in seconds, and export everything at any time. Your data is yours — no lock-in, ever.",
    detail: "CSV import with mapping, one-click full export.",
  },
];

export type Faq = { question: string; answer: string };

export const FAQS: Faq[] = [
  {
    question: "Do I need to connect my bank account?",
    answer:
      "No. Subscriptly is intentionally manual-first. You add subscriptions yourself — or import them from a CSV — so you never have to hand over bank credentials. That keeps setup fast, private, and under your control.",
  },
  {
    question: "How do renewal reminders work?",
    answer:
      "For each subscription you choose how early you want to be reminded. By default we send a reminder 7 days and 1 day before a renewal, plus a summary at the start of each month. You can change the timing per subscription, or mute reminders for services you always want to keep.",
  },
  {
    question: "What counts as a subscription?",
    answer:
      "Anything that bills on a cycle: streaming, software, memberships, insurance, utilities, rent tools, even a weekly cleaning service. If it repeats, it belongs in Subscriptly. One-off purchases do not count toward your plan limit.",
  },
  {
    question: "Can I track subscriptions in different currencies?",
    answer:
      "Yes. Add each subscription in its billing currency and Subscriptly converts it to your home currency for totals and analytics. The original amount is always shown alongside the converted figure, so there are no surprises.",
  },
  {
    question: "What is the Savings Assistant?",
    answer:
      "It is a set of transparent rules — not a black box. It looks for likely duplicates (two tools doing the same job), subscriptions you have not marked as used recently, annual plans that would be cheaper than monthly billing, and free trials about to convert. Every suggestion explains why it was made.",
  },
  {
    question: "Can I cancel or change my plan at any time?",
    answer:
      "Yes. Upgrade, downgrade, or cancel in two clicks from Settings. Paid plans are not auto-renewed without notice, and downgrading to Free keeps all of your data — you simply pause tracking beyond the Free limit until you upgrade again.",
  },
  {
    question: "Is my data exported if I leave?",
    answer:
      "Always. Export a complete CSV of your subscriptions, payment history, and categories at any time from Settings. If you delete your account, your data is permanently removed — we do not retain a shadow copy for marketing.",
  },
  {
    question: "Does Subscriptly work for teams and small businesses?",
    answer:
      "The Team plan adds a shared workspace, per-member permissions, and a combined view across everyone’s tools. It is designed for small teams (2–30 people) who need to stop paying twice for the same software.",
  },
];

export type PricingPlan = {
  name: string;
  monthlyPrice: number;
  annualPrice: number; // total per year for monthly-billed equivalent display, or per-user
  annualMonthlyEquivalent: number;
  unit: string;
  blurb: string;
  cta: string;
  featured: boolean;
  features: string[];
};

export const PRICING_PLANS: PricingPlan[] = [
  {
    name: "Free",
    monthlyPrice: 0,
    annualPrice: 0,
    annualMonthlyEquivalent: 0,
    unit: "forever",
    blurb: "For getting your subscriptions in one place.",
    cta: "Start for free",
    featured: false,
    features: [
      "Up to 10 subscriptions",
      "Renewal reminders (email)",
      "Monthly spending total",
      "1 currency",
      "CSV import & export",
      "7-day reminder window",
    ],
  },
  {
    name: "Pro",
    monthlyPrice: 6,
    annualPrice: 60,
    annualMonthlyEquivalent: 5,
    unit: "per month",
    blurb: "For individuals who want full control and insight.",
    cta: "Start Pro trial",
    featured: true,
    features: [
      "Unlimited subscriptions",
      "Smart reminders (7 / 3 / 1 day)",
      "Full analytics & trends",
      "Price-increase alerts",
      "Savings Assistant",
      "Multi-currency (30+)",
      "Categories & payment methods",
      "Priority support",
    ],
  },
  {
    name: "Team",
    monthlyPrice: 12,
    annualPrice: 115,
    annualMonthlyEquivalent: 9.6,
    unit: "per user / month",
    blurb: "For small teams paying for the same tools twice.",
    cta: "Start Team trial",
    featured: false,
    features: [
      "Everything in Pro",
      "Shared team workspace",
      "Per-member permissions",
      "Duplicate detection across team",
      "Admin billing & invoices",
      "Approval workflows",
      "SSO (coming soon)",
    ],
  },
];

export const COMPANIES_STRIP = [
  "Northwind",
  "Helio Labs",
  "Framecast",
  "Loopwork",
  "Atelier Co",
  "Meridian",
  "Petal & Post",
  "Stackline",
];
