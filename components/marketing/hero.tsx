"use client";

import Link from "next/link";
import { motion, type Variants } from "motion/react";
import { ArrowRight, Check, ShieldCheck } from "@/components/icons";
import { EASE_OUT } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { DashboardMock } from "./dashboard-mock";
import { Tilt } from "./tilt";
import { COMPANIES_STRIP } from "./data";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

export function Hero({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const primaryHref = isAuthenticated ? "/app" : "/signup";
  const primaryLabel = isAuthenticated ? "Open dashboard" : "Get started free";

  return (
    <section className="relative overflow-hidden border-b">
      <div
        className="dotgrid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-6xl px-4 pt-16 pb-14 sm:px-6 lg:px-8 lg:pt-24 lg:pb-24">
        <motion.div
          className="grid items-center gap-14 lg:grid-cols-[1.02fr_1fr] lg:gap-14"
          variants={container}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={container}>
            <motion.p
              variants={item}
              className="inline-flex items-center gap-2.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase shadow-xs"
            >
              <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
              Subscription tracking, without bank access
            </motion.p>
            <motion.h1
              variants={item}
              className="mt-6 font-display text-5xl leading-[1.04] font-semibold tracking-[-0.02em] text-balance sm:text-6xl lg:text-7xl"
            >
              Every subscription, <span className="text-primary">under control.</span>
            </motion.h1>
            <motion.p
              variants={item}
              className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground"
            >
              Subscriptly keeps every recurring charge in one calm place — renewal reminders
              before you are billed, clear spending analytics, and honest price-increase alerts.
              No bank login. No surprises.
            </motion.p>
            <motion.div variants={item} className="mt-9 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild className="h-12 px-6 text-base">
                <Link href={primaryHref}>
                  {primaryLabel} <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 px-6 text-base">
                <Link href="/pricing">See pricing</Link>
              </Button>
            </motion.div>
            <motion.ul
              variants={item}
              className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
            >
              <li className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" /> Free for up to 10 subscriptions
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" /> No card required
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-primary" /> Export anytime
              </li>
            </motion.ul>
          </motion.div>
          <motion.div variants={item}>
            <Tilt>
              <DashboardMock />
            </Tilt>
          </motion.div>
        </motion.div>

        <div className="mt-20 border-t border-border pt-10">
          <p className="text-center text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Made for the services you already pay for
          </p>
          <div className="marquee-paused relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <div className="animate-marquee flex w-max items-center gap-x-10 pr-10">
              {[...COMPANIES_STRIP, ...COMPANIES_STRIP].map((name, i) => (
                <span
                  key={`${name}-${i}`}
                  aria-hidden={i >= COMPANIES_STRIP.length}
                  className="font-display text-lg font-semibold tracking-[-0.01em] whitespace-nowrap text-foreground/40 transition-colors hover:text-foreground/70"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
          <p className="mt-4 text-center text-[11px] text-muted-foreground/80">
            Just a few of the recurring charges people track first — add yours in about a minute each.
          </p>
        </div>
      </div>
    </section>
  );
}
