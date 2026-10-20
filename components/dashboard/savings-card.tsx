"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, CheckCircle, PiggyBank } from "@/components/icons";
import { AnimatedMoney, EASE_OUT } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Savings spotlight. The bar shows potential monthly saving as a share of
 * the normalized monthly spend — both figures come straight from the
 * dashboard service, so the ratio is real, never decorative.
 */
export function SavingsCard({
  savingsMinor,
  monthlySpendMinor,
  count,
  currency,
}: {
  savingsMinor: number;
  monthlySpendMinor: number;
  count: number;
  currency: string;
}) {
  const reduce = useReducedMotion();
  const share =
    monthlySpendMinor > 0 ? Math.min(1, Math.max(0, savingsMinor / monthlySpendMinor)) : 0;
  const pct = Math.round(share * 100);
  const hasSavings = count > 0 && savingsMinor > 0;

  return (
    <Card className="h-full border-primary/25 bg-primary/[0.05]">
      <CardHeader className="flex flex-row items-start justify-between pb-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Potential savings
        </CardTitle>
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
          <PiggyBank className="size-5" />
        </span>
      </CardHeader>
      <CardContent>
        {hasSavings ? (
          <>
            <p className="font-display text-[34px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
              <AnimatedMoney minor={savingsMinor} currency={currency} />
              <span className="text-sm font-normal text-muted-foreground"> /mo</span>
            </p>
            <div
              className="mt-4 h-2 overflow-hidden rounded-full bg-primary/15"
              role="img"
              aria-label={`Potential saving is about ${pct}% of monthly spend`}
            >
              {reduce ? (
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.max(share * 100, 2)}%` }}
                />
              ) : (
                <motion.div
                  className="h-full rounded-full bg-primary"
                  initial={{ width: "0%" }}
                  whileInView={{ width: `${Math.max(share * 100, 2)}%` }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.2 }}
                />
              )}
            </div>
            <p className="mt-2.5 text-xs text-muted-foreground">
              About {pct}% of your monthly spend, across {count}{" "}
              {count === 1 ? "opportunity" : "opportunities"} from the rules-based assistant.
            </p>
            <Button asChild size="sm" className="mt-4">
              <Link href="/app/savings">
                Review savings <ArrowRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </>
        ) : (
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
              <CheckCircle className="size-5" />
            </span>
            <div>
              <p className="font-display text-lg leading-snug font-semibold">
                Nothing to trim right now
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                The assistant found no high costs, ending trials, price rises or overlaps. It
                keeps watching every renewal.
              </p>
              <Button asChild variant="ghost" size="sm" className="mt-2 -ml-2">
                <Link href="/app/savings">
                  Open savings <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
