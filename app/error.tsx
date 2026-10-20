"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

/**
 * Root error boundary. Plain language only — the technical error goes to
 * the console, never to the screen. "Try again" re-renders the segment via
 * reset(); "Back to home" is always there as an escape hatch.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-full flex-1 items-center bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <BrandMark className="size-12 rounded-2xl" />
        <p className="mt-8 inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
          <span className="size-1.5 rounded-[2px] bg-primary" aria-hidden="true" />
          Something went wrong
        </p>
        <h1 className="mt-5 max-w-xl font-display text-5xl font-semibold tracking-[-0.02em] text-balance sm:text-6xl">
          Something interrupted Subscriptly.
        </h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
          An unexpected hiccup stopped this page from loading. Your subscriptions and data are
          safe — please try again, and if it keeps happening, head back home and try from
          there.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={reset} className="h-12 px-6 text-base">
            Try again <ArrowRight className="size-4" />
          </Button>
          <Button size="lg" variant="outline" asChild className="h-12 px-6 text-base">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
