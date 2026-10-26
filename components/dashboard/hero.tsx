"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { ArrowRight, CalendarDays, Plus } from "@/components/icons";
import { AnimatedMoney, EASE_OUT } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

/**
 * Slow-drifting tinted aurora + dot texture behind the hero. Pure CSS
 * (transform-only keyframes, killed under prefers-reduced-motion in
 * globals.css) and theme-adaptive via color-mix on the palette variables.
 */
export function Aurora() {
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden">
      <div
        className="aurora-blob aurora-blob-a -top-36 -left-24 size-[26rem]"
        style={{
          background:
            "radial-gradient(circle, color-mix(in oklab, var(--primary) 22%, transparent) 0%, transparent 65%)",
        }}
      />
      <div
        className="aurora-blob aurora-blob-b -right-28 -bottom-44 size-[30rem]"
        style={{
          background:
            "radial-gradient(circle, color-mix(in oklab, var(--chart-2) 17%, transparent) 0%, transparent 65%)",
        }}
      />
      <div className="dotgrid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,black,transparent)]" />
    </div>
  );
}

function subscribeFinePointer(callback: () => void) {
  const mq = window.matchMedia("(pointer: fine)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getFinePointer() {
  return window.matchMedia("(pointer: fine)").matches;
}

const heroGroup = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const heroItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

export interface NextChargeTeaser {
  name: string;
  daysLabel: string;
  dateLabel: string;
}

export function DashboardHero({
  greeting,
  firstName,
  dateLine,
  monthlyMinor,
  currency,
  previousMonthMinor,
  otherCurrencies,
  fxAsOf,
  nextCharge,
}: {
  greeting: string;
  firstName: string | null;
  dateLine: string;
  monthlyMinor: number;
  currency: string;
  previousMonthMinor: number;
  otherCurrencies: string[];
  /** When totals were converted into `currency`, the rates' fetch date. */
  fxAsOf?: Date | null;
  nextCharge: NextChargeTeaser | null;
}) {
  const reduce = useReducedMotion();
  const finePointer = useSyncExternalStore(subscribeFinePointer, getFinePointer, () => false);
  const mx = useMotionValue(-500);
  const my = useMotionValue(-500);
  const spotlight = useMotionTemplate`radial-gradient(340px circle at ${mx}px ${my}px, color-mix(in oklab, var(--primary) 11%, transparent), transparent 70%)`;

  const spotlightOn = finePointer && !reduce;

  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-raised"
      onPointerMove={
        spotlightOn
          ? (event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              mx.set(event.clientX - rect.left);
              my.set(event.clientY - rect.top);
            }
          : undefined
      }
      onPointerLeave={
        spotlightOn
          ? () => {
              mx.set(-500);
              my.set(-500);
            }
          : undefined
      }
    >
      <Aurora />
      {spotlightOn && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{ background: spotlight }}
        />
      )}

      <motion.div
        className="relative z-10 flex flex-col gap-10 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between lg:p-10"
        variants={reduce ? undefined : heroGroup}
        initial={reduce ? undefined : "hidden"}
        animate={reduce ? undefined : "show"}
      >
        <div className="min-w-0">
          <motion.p
            variants={reduce ? undefined : heroItem}
            className="text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase"
          >
            {dateLine}
          </motion.p>
          <motion.h1
            variants={reduce ? undefined : heroItem}
            className="mt-2 font-display text-[34px] leading-[1.05] font-semibold tracking-[-0.02em] sm:text-[44px]"
          >
            {greeting}
            {firstName ? `, ${firstName}` : ""}
          </motion.h1>

          <motion.div variants={reduce ? undefined : heroItem} className="mt-8 sm:mt-10">
            <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Monthly spend · {currency}
            </p>
            <p className="mt-1 font-display text-[clamp(3.25rem,7.5vw,5.75rem)] leading-[0.95] font-semibold tracking-[-0.03em] tabular-nums">
              <AnimatedMoney minor={monthlyMinor} currency={currency} />
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              {previousMonthMinor > 0 && (
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/[0.07] px-3 py-1 text-xs font-medium text-accent-foreground">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Recorded last month: {formatMoney(previousMonthMinor, currency)}
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                Normalized across every billing interval
              </span>
            </div>
            {otherCurrencies.length > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                Subscriptions in {otherCurrencies.join(", ")} are tracked separately and never
                mixed into this total.
              </p>
            )}
            {fxAsOf && (
              <p className="mt-2 text-xs text-muted-foreground">
                Totals include all currencies, converted at rates from{" "}
                {fxAsOf.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.
              </p>
            )}
          </motion.div>
        </div>

        <motion.div
          variants={reduce ? undefined : heroItem}
          className="flex shrink-0 flex-col items-start gap-4 lg:items-end"
        >
          {nextCharge && (
            <div className="lg:text-right">
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase lg:justify-end">
                <CalendarDays className="size-3.5" /> Next charge
              </p>
              <p className="mt-1.5 max-w-[240px] truncate text-sm font-medium" title={nextCharge.name}>
                {nextCharge.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {nextCharge.daysLabel} · {nextCharge.dateLabel}
              </p>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="lg" className="shadow-raised">
              <Link href="/app/subscriptions?new=1">
                <Plus className="mr-1 size-4" /> Add subscription
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/app/calendar">
                Calendar <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
