"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { Check } from "@/components/icons";
import { EASE_OUT } from "@/components/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PRICING_PLANS } from "./data";
import { cn } from "@/lib/utils";

const grid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const cardReveal: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

export function PricingTable({ compact = false }: { compact?: boolean }) {
  const [annual, setAnnual] = useState(true);

  return (
    <div>
      <div className="mb-10 flex flex-col items-center gap-3">
        <div
          className="inline-flex items-center rounded-full border border-border bg-card p-1 shadow-xs"
          role="group"
          aria-label="Billing period"
        >
          <button
            type="button"
            onClick={() => setAnnual(false)}
            aria-pressed={!annual}
            className={cn(
              "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
              !annual ? "text-background" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {!annual && (
              <motion.span
                layoutId="billing-period-pill"
                className="absolute inset-0 rounded-full bg-foreground shadow-xs"
                transition={{ type: "spring", stiffness: 480, damping: 38, mass: 0.7 }}
              />
            )}
            <span className="relative">Monthly</span>
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            aria-pressed={annual}
            className={cn(
              "relative rounded-full px-4 py-2 text-sm font-medium transition-colors",
              annual ? "text-background" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {annual && (
              <motion.span
                layoutId="billing-period-pill"
                className="absolute inset-0 rounded-full bg-foreground shadow-xs"
                transition={{ type: "spring", stiffness: 480, damping: 38, mass: 0.7 }}
              />
            )}
            <span className="relative">
              Annual <span className="ml-1 text-xs text-primary">Save ~17%</span>
            </span>
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Example launch pricing. Billed in USD. Cancel anytime — no lock-in.
        </p>
      </div>

      <motion.div
        className="grid gap-4 lg:grid-cols-3"
        variants={grid}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-64px" }}
      >
        {PRICING_PLANS.map((plan) => {
          const isFree = plan.monthlyPrice === 0;
          const displayPrice = isFree
            ? 0
            : annual
              ? plan.annualMonthlyEquivalent
              : plan.monthlyPrice;
          const priceLabel = isFree
            ? "$0"
            : `$${Number.isInteger(displayPrice) ? displayPrice : displayPrice.toFixed(2)}`;
          const featured = plan.featured;
          return (
            <motion.div key={plan.name} variants={cardReveal} className="h-full">
            <Card
              className={cn(
                "flex h-full flex-col",
                featured &&
                  "border-foreground bg-foreground text-background shadow-raised lg:-translate-y-2",
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="font-display text-xl">{plan.name}</CardTitle>
                  {featured && <Badge className="border-transparent bg-primary text-primary-foreground">Most popular</Badge>}
                </div>
                <CardDescription className={featured ? "text-background/60" : undefined}>
                  {plan.blurb}
                </CardDescription>
                <div className="pt-5">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={annual ? "annual" : "monthly"}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.22, ease: EASE_OUT }}
                    >
                      <span className="font-display text-5xl font-semibold tracking-[-0.02em] tabular-nums">
                        {priceLabel}
                      </span>
                      <span
                        className={cn(
                          "ml-1.5 text-sm",
                          featured ? "text-background/60" : "text-muted-foreground",
                        )}
                      >
                        {isFree ? "/ forever" : annual ? "/ mo, billed annually" : "/ mo, billed monthly"}
                      </span>
                      {!isFree && (
                        <p
                          className={cn(
                            "mt-1.5 text-xs",
                            featured ? "text-background/60" : "text-muted-foreground",
                          )}
                        >
                          {annual
                            ? `$${plan.annualPrice} per year${plan.name === "Team" ? " per user" : ""}`
                            : `$${plan.monthlyPrice} per month${plan.name === "Team" ? " per user" : ""}`}
                          {plan.name === "Team" && annual ? " (rounded)" : ""}
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-2.5">
                  {(compact ? plan.features.slice(0, 5) : plan.features).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter
                className={cn(
                  "mt-auto",
                  featured && "border-white/10 bg-white/5",
                )}
              >
                <Button
                  className="w-full"
                  variant={featured ? "default" : "outline"}
                  asChild
                >
                  <Link href="/signup">{plan.cta}</Link>
                </Button>
              </CardFooter>
            </Card>
            </motion.div>
          );
        })}
      </motion.div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        All plans include CSV export, data portability, and the ability to downgrade without losing
        your history. Team pricing is per user per month.
      </p>
    </div>
  );
}
