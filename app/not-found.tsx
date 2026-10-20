import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { BrandLockup } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

/**
 * Custom 404 in the marketing design language: warm paper, the ink brand
 * tile, one friendly line and a clear way back. Rendered for any route
 * that doesn't exist.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6 lg:px-8">
          <BrandLockup />
        </div>
      </header>
      <main className="flex flex-1 items-center">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
            <span className="size-1.5 rounded-[2px] bg-primary" aria-hidden="true" />
            404 · Not on the calendar
          </p>
          <h1 className="mt-5 max-w-xl font-display text-5xl font-semibold tracking-[-0.02em] text-balance sm:text-6xl">
            This page isn&apos;t on the calendar.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            The page you&apos;re looking for has moved, been renamed, or never existed — a bit
            like a subscription you forgot you cancelled. Let&apos;s get you back to the ones
            that count.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild className="h-12 px-6 text-base">
              <Link href="/">
                Back to home <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="h-12 px-6 text-base">
              <Link href="/features">Explore features</Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
