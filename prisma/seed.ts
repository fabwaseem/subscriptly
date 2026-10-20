/**
 * Development seed — creates ONE demo account with realistic sample data.
 * Every record belongs to the demo user and is clearly demo data.
 *
 * Login: demo@subscriptly.app / demo-password-123
 *
 * Run with: npm run db:seed
 */
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEMO_EMAIL = "demo@subscriptly.app";
const DEMO_PASSWORD = "demo-password-123";

function daysFromNow(days: number, hourUTC = 12): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  d.setUTCHours(hourUTC, 0, 0, 0);
  return d;
}

/** Same day-of-month, k months earlier (clamped to that month's last day). */
function monthsBefore(date: Date, k: number): Date {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - k, 1, 12));
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return d;
}

async function main() {
  console.log("Seeding Subscriptly demo data...");

  // Idempotent: remove any previous demo account (cascades to its data).
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const user = await prisma.user.create({
    data: {
      id: "demo-user-subscriptly",
      name: "Demo User",
      email: DEMO_EMAIL,
      emailVerified: true,
    },
  });

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  await prisma.account.create({
    data: {
      id: "demo-account-credential",
      accountId: user.id,
      providerId: "credential",
      userId: user.id,
      password: passwordHash,
    },
  });

  await prisma.userPreferences.create({
    data: { userId: user.id, currency: "USD", timezone: "America/New_York", theme: "system" },
  });

  const categoryDefs = [
    { name: "Streaming", color: "#e11d48", icon: "play" },
    { name: "Music", color: "#f59e0b", icon: "music" },
    { name: "Developer Tools", color: "#0ea5e9", icon: "code" },
    { name: "AI & Productivity", color: "#7c6cf6", icon: "sparkles" },
    { name: "Cloud & Hosting", color: "#06b6d4", icon: "cloud" },
    { name: "Domains", color: "#10b981", icon: "globe" },
    { name: "Design", color: "#ec4899", icon: "pen-tool" },
    { name: "Utilities", color: "#64748b", icon: "plug" },
  ];
  const categories = new Map<string, string>();
  for (const def of categoryDefs) {
    const created = await prisma.category.create({
      data: { userId: user.id, name: def.name, color: def.color, icon: def.icon, isDefault: true },
    });
    categories.set(def.name, created.id);
  }

  const visa = await prisma.paymentMethod.create({
    data: { userId: user.id, name: "Visa ···· 4242", type: "CARD", brand: "Visa", last4: "4242", isDefault: true, expiryMonth: 8, expiryYear: 2028 },
  });
  const amex = await prisma.paymentMethod.create({
    data: { userId: user.id, name: "Amex ···· 1005", type: "CARD", brand: "American Express", last4: "1005", expiryMonth: 3, expiryYear: 2027 },
  });

  interface SubDef {
    name: string;
    provider: string;
    amountMinor: number;
    intervalCount: number;
    intervalUnit: "WEEK" | "MONTH" | "QUARTER" | "YEAR";
    anchorInDays: number;
    category: string;
    status: "ACTIVE" | "TRIAL" | "CANCELLED";
    trialEndsInDays?: number;
    payment: "visa" | "amex";
    tags: string[];
    previousPriceMinor?: number;
    notes?: string;
  }

  const subs: SubDef[] = [
    { name: "Netflix", provider: "Netflix", amountMinor: 1549, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 3, category: "Streaming", status: "ACTIVE", payment: "visa", tags: ["video", "4k"], previousPriceMinor: 1399, notes: "Premium plan, shared with family." },
    { name: "Spotify", provider: "Spotify", amountMinor: 1199, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 9, category: "Music", status: "ACTIVE", payment: "visa", tags: ["music"] },
    { name: "GitHub Copilot", provider: "GitHub", amountMinor: 1000, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 6, category: "Developer Tools", status: "ACTIVE", payment: "amex", tags: ["dev", "ai"] },
    { name: "ChatGPT Plus", provider: "OpenAI", amountMinor: 2000, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 5, category: "AI & Productivity", status: "ACTIVE", payment: "amex", tags: ["ai"] },
    { name: "Vercel Pro", provider: "Vercel", amountMinor: 2000, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 12, category: "Cloud & Hosting", status: "ACTIVE", payment: "amex", tags: ["hosting", "dev"] },
    { name: "Domain — example.com", provider: "Namecheap", amountMinor: 1398, intervalCount: 1, intervalUnit: "YEAR", anchorInDays: 40, category: "Domains", status: "ACTIVE", payment: "visa", tags: ["domain"] },
    { name: "Notion Plus", provider: "Notion", amountMinor: 12000, intervalCount: 1, intervalUnit: "YEAR", anchorInDays: 65, category: "AI & Productivity", status: "ACTIVE", payment: "visa", tags: ["notes"], notes: "Billed yearly." },
    { name: "iCloud+", provider: "Apple", amountMinor: 299, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 15, category: "Utilities", status: "ACTIVE", payment: "visa", tags: ["storage"] },
    { name: "Figma", provider: "Figma", amountMinor: 1500, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 4, category: "Design", status: "TRIAL", trialEndsInDays: 4, payment: "amex", tags: ["design"] },
    { name: "Hulu", provider: "Hulu", amountMinor: 799, intervalCount: 1, intervalUnit: "MONTH", anchorInDays: 20, category: "Streaming", status: "CANCELLED", payment: "visa", tags: ["video"], notes: "Cancelled — barely used it." },
    { name: "JetBrains Toolbox", provider: "JetBrains", amountMinor: 28900, intervalCount: 1, intervalUnit: "YEAR", anchorInDays: 110, category: "Developer Tools", status: "ACTIVE", payment: "amex", tags: ["dev", "ide"] },
  ];

  for (const def of subs) {
    const anchor = daysFromNow(def.anchorInDays);
    const start = monthsBefore(anchor, 7);
    const created = await prisma.subscription.create({
      data: {
        userId: user.id,
        name: def.name,
        provider: def.provider,
        amountMinor: def.amountMinor,
        currency: "USD",
        intervalCount: def.intervalCount,
        intervalUnit: def.intervalUnit,
        billingAnchor: anchor,
        startDate: start,
        trialEndsAt: def.trialEndsInDays ? daysFromNow(def.trialEndsInDays) : null,
        status: def.status,
        notes: def.notes ?? null,
        tags: def.tags,
        categoryId: categories.get(def.category),
        paymentMethodId: def.payment === "visa" ? visa.id : amex.id,
      },
    });

    // Price history: original price, plus the current one when it increased.
    if (def.previousPriceMinor) {
      await prisma.priceHistory.create({
        data: { userId: user.id, subscriptionId: created.id, amountMinor: def.previousPriceMinor, currency: "USD", effectiveAt: start },
      });
    }
    await prisma.priceHistory.create({
      data: { userId: user.id, subscriptionId: created.id, amountMinor: def.amountMinor, currency: "USD", effectiveAt: def.previousPriceMinor ? daysFromNow(-45) : start },
    });

    // Recorded charges for the last 5 months (monthly plans only) so the
    // dashboard trend chart shows real history.
    if (def.intervalUnit === "MONTH" && def.status !== "TRIAL") {
      for (let k = 1; k <= 5; k++) {
        const chargedAt = monthsBefore(anchor, k);
        if (def.status === "CANCELLED" && k === 1) continue; // stopped last month
        await prisma.charge.create({
          data: {
            userId: user.id,
            subscriptionId: created.id,
            amountMinor: k >= 2 && def.previousPriceMinor ? def.previousPriceMinor : def.amountMinor,
            currency: "USD",
            chargedAt,
          },
        });
      }
    }
  }

  await prisma.activityLog.createMany({
    data: [
      { userId: user.id, action: "subscription.created", entityType: "subscription", metaJson: { name: "Figma" }, createdAt: daysFromNow(-1) },
      { userId: user.id, action: "subscription.status.cancelled", entityType: "subscription", metaJson: { name: "Hulu" }, createdAt: daysFromNow(-6) },
      { userId: user.id, action: "charge.recorded", entityType: "subscription", metaJson: { name: "Netflix", amountMinor: 1549 }, createdAt: daysFromNow(-27) },
    ],
  });

  console.log(`Seed complete. Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
