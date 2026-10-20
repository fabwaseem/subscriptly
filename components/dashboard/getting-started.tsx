"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { CreditCard, Plus } from "@/components/icons";
import { AddPaymentMethodDialog } from "@/components/add-payment-method-dialog";
import { EASE_OUT } from "@/components/motion-primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Animated tick drawn inside a completed step's chip (static if reduced motion). */
function StepCheck() {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <motion.path
        d="M5 12.5l4.2 4.2L19 7"
        stroke="currentColor"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.15 }}
      />
    </svg>
  );
}

const group = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

/**
 * Two-step first-run guide shown on the empty dashboard. State comes from
 * real data passed by the server page: step 1 completes when the user has
 * at least one payment method. Nothing is blocked — the subscription step
 * stays reachable first; the flow simply leads with the card, because
 * renewals get charged to one.
 */
export function GettingStarted({
  hasPaymentMethod,
  paymentMethodLabel,
}: {
  hasPaymentMethod: boolean;
  paymentMethodLabel: string | null;
}) {
  const router = useRouter();
  const [addCardOpen, setAddCardOpen] = useState(false);
  const currentStep = hasPaymentMethod ? 2 : 1;

  return (
    <div className="rounded-2xl border border-border bg-background/60 p-5 shadow-card backdrop-blur sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-base font-semibold tracking-[-0.01em]">Getting started</h2>
        <p className="text-xs font-medium text-muted-foreground tabular-nums">
          Step {currentStep} of 2
        </p>
      </div>

      <motion.ol
        className="mt-5"
        variants={group}
        initial="hidden"
        animate="show"
        aria-label="Getting started steps"
      >
        {/* Step 1 — payment method */}
        <motion.li variants={item} className="flex gap-4">
          <div className="flex flex-col items-center" aria-hidden>
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                hasPaymentMethod
                  ? "bg-primary text-primary-foreground"
                  : "border-2 border-primary bg-card text-primary ring-4 ring-primary/15",
              )}
            >
              {hasPaymentMethod ? <StepCheck /> : "1"}
            </span>
            <span className="relative mt-1.5 w-px flex-1 bg-border">
              <motion.span
                className="absolute inset-0 origin-top bg-primary"
                initial={{ scaleY: 0 }}
                animate={{ scaleY: hasPaymentMethod ? 1 : 0 }}
                transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.2 }}
              />
            </span>
          </div>

          <div className="min-w-0 flex-1 pb-8">
            {hasPaymentMethod ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1.5">
                <p className="font-medium">
                  Payment method added <span className="sr-only">(step completed)</span>
                </p>
                {paymentMethodLabel && (
                  <span className="text-sm text-muted-foreground">
                    {paymentMethodLabel} is on file
                  </span>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => setAddCardOpen(true)}
                >
                  <Plus className="mr-1 size-3.5" /> Add another
                </Button>
              </div>
            ) : (
              <>
                <p className="pt-1 font-display text-lg leading-snug font-semibold">
                  Add your card <span className="sr-only">(current step)</span>
                </p>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                  Most subscriptions renew onto a card. Add the one you use — just a label and the
                  last 4 digits — and every renewal can be tied to the card it charges, so you can
                  see what each card carries.
                </p>
                <Button className="mt-4 shadow-raised" onClick={() => setAddCardOpen(true)}>
                  <CreditCard className="mr-1.5 size-4" /> Add a card
                </Button>
              </>
            )}
          </div>
        </motion.li>

        {/* Step 2 — first subscription */}
        <motion.li variants={item} className="flex gap-4">
          <div className="flex flex-col items-center" aria-hidden>
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                hasPaymentMethod
                  ? "border-2 border-primary bg-card text-primary ring-4 ring-primary/15"
                  : "border border-border bg-card text-muted-foreground",
              )}
            >
              2
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "pt-1 font-display text-lg leading-snug font-semibold",
                !hasPaymentMethod && "text-muted-foreground",
              )}
            >
              Add your first subscription
              {hasPaymentMethod && <span className="sr-only">(current step)</span>}
            </p>
            <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
              Netflix, Spotify, the gym — add what you pay for and Subscriptly will track its
              renewals, normalize its cost, and warn you before every charge.
            </p>
            <Button
              asChild
              variant={hasPaymentMethod ? "default" : "outline"}
              className={cn("mt-4", hasPaymentMethod && "shadow-raised")}
            >
              <Link href="/app/subscriptions?new=1">
                <Plus className="mr-1 size-4" /> Add your first subscription
              </Link>
            </Button>
          </div>
        </motion.li>
      </motion.ol>

      <AddPaymentMethodDialog
        open={addCardOpen}
        onOpenChange={setAddCardOpen}
        onCreated={() => router.refresh()}
      />
    </div>
  );
}
