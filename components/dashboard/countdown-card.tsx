"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { CalendarClock } from "@/components/icons";
import { AnimatedCount, EASE_OUT } from "@/components/motion-primitives";
import { ProviderChip } from "@/components/provider-chip";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";

export interface NextRenewal {
  subscriptionId: string;
  name: string;
  providerName: string;
  amountMinor: number;
  currency: string;
  dateLabel: string;
  intervalLabel: string;
  daysLeft: number;
  /** Length of one full billing cycle in days (from the billing engine). */
  cycleDays: number;
}

const RING_SIZE = 132;
const RING_STROKE = 10;
const RING_R = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RING_R;

/**
 * Countdown to the next renewal. The ring shows how much of the current
 * billing cycle has already elapsed; the stroke sweeps to its resting
 * offset when the card first scrolls into view. Reduced motion renders
 * the ring settled, with no sweep.
 */
export function CountdownCard({ next }: { next: NextRenewal | null }) {
  const reduce = useReducedMotion();

  const progress = next
    ? next.cycleDays > 0
      ? Math.min(1, Math.max(0, 1 - next.daysLeft / next.cycleDays))
      : 1
    : 0;
  const restingOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between pb-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">Next renewal</CardTitle>
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <CalendarClock className="size-5" />
        </span>
      </CardHeader>
      <CardContent>
        {next === null ? (
          <div className="py-6 text-center">
            <p className="font-display text-lg font-semibold">All quiet</p>
            <p className="mx-auto mt-1 max-w-[230px] text-sm text-muted-foreground">
              Nothing is due in the next 30 days. Your future renewals will count down here.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-5">
            <div
              className="relative shrink-0"
              style={{ width: RING_SIZE, height: RING_SIZE }}
              role="img"
              aria-label={`${next.name} renews in ${next.daysLeft} ${next.daysLeft === 1 ? "day" : "days"}`}
            >
              <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90">
                <circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RING_R}
                  fill="none"
                  strokeWidth={RING_STROKE}
                  className="stroke-border"
                />
                {reduce ? (
                  <circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RING_R}
                    fill="none"
                    strokeWidth={RING_STROKE}
                    strokeLinecap="round"
                    className="stroke-primary"
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={restingOffset}
                  />
                ) : (
                  <motion.circle
                    cx={RING_SIZE / 2}
                    cy={RING_SIZE / 2}
                    r={RING_R}
                    fill="none"
                    strokeWidth={RING_STROKE}
                    strokeLinecap="round"
                    className="stroke-primary"
                    strokeDasharray={CIRCUMFERENCE}
                    initial={{ strokeDashoffset: CIRCUMFERENCE }}
                    whileInView={{ strokeDashoffset: restingOffset }}
                    viewport={{ once: true, margin: "-40px" }}
                    transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.15 }}
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[34px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
                  {next.daysLeft === 0 ? "0" : <AnimatedCount value={next.daysLeft} />}
                </span>
                <span className="mt-1 text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                  {next.daysLeft === 0
                    ? "due today"
                    : next.daysLeft === 1
                      ? "day left"
                      : "days left"}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <ProviderChip name={next.providerName} size="sm" />
                <Link
                  href={`/app/subscriptions/${next.subscriptionId}`}
                  className="truncate text-sm font-semibold hover:underline"
                >
                  {next.name}
                </Link>
              </div>
              <p className="mt-3 font-display text-[26px] leading-none font-semibold tracking-[-0.02em] tabular-nums">
                {formatMoney(next.amountMinor, next.currency)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {next.dateLabel} · {next.intervalLabel}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
