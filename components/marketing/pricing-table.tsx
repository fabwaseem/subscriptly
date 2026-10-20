"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PRICING_PLANS } from "./data";
import { cn } from "@/lib/utils";

export function PricingTable({ compact = false }: { compact?: boolean }) {
  const [annual, setAnnual] = useState(true);

  return (
    <div>
      <div className="mb-8 flex flex-col items-center gap-3">
        <div
          className="inline-flex items-center rounded-full border bg-muted/50 p-1"
          role="group"
          aria-label="Billing period"
        >
          <button
            type="button"
            onClick={() => setAnnual(false)}
            aria-pressed={!annual}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              !annual ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            aria-pressed={annual}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              annual ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            Annual <span className="ml-1 text-xs text-primary">Save ~17%</span>
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Example launch pricing. Billed in USD. Cancel anytime — no lock-in.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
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
          return (
            <Card
              key={plan.name}
              className={cn(
                "flex h-full flex-col",
                plan.featured && "border-primary/40 shadow-lg shadow-primary/5 ring-1 ring-primary/20",
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                  {plan.featured && <Badge>Most popular</Badge>}
                </div>
                <CardDescription>{plan.blurb}</CardDescription>
                <div className="pt-4">
                  <span className="text-4xl font-semibold tracking-tight">{priceLabel}</span>
                  <span className="ml-1.5 text-sm text-muted-foreground">
                    {isFree ? "/ forever" : annual ? "/ mo, billed annually" : "/ mo, billed monthly"}
                  </span>
                  {!isFree && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {annual
                        ? `$${plan.annualPrice} per year${plan.name === "Team" ? " per user" : ""}`
                        : `$${plan.monthlyPrice} per month${plan.name === "Team" ? " per user" : ""}`}
                      {plan.name === "Team" && annual ? " (rounded)" : ""}
                    </p>
                  )}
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
              <CardFooter className="mt-auto">
                <Button
                  className="w-full"
                  variant={plan.featured ? "default" : "outline"}
                  asChild
                >
                  <Link href="/signup">{plan.cta}</Link>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        All plans include CSV export, data portability, and the ability to downgrade without losing
        your history. Team pricing is per user per month.
      </p>
    </div>
  );
}
