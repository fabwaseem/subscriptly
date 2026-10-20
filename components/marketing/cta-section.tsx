import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";

export function CtaSection({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-foreground px-6 py-12 text-center text-background sm:px-10 sm:py-16">
      <div
        className="dotgrid pointer-events-none absolute inset-0 opacity-20 [mask-image:radial-gradient(ellipse_70%_80%_at_50%_50%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="relative">
        <h2 className="mx-auto max-w-xl font-display text-3xl font-semibold tracking-[-0.02em] text-balance sm:text-4xl">
          Stop paying for subscriptions you forgot you had.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-background/70 sm:text-base">
          Add your first subscriptions in minutes. Free for up to 10 — no card, no bank login,
          no commitment.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild className="h-12 px-6 text-base">
            <Link href={isAuthenticated ? "/app" : "/signup"}>
              {isAuthenticated ? "Open dashboard" : "Create free account"} <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
            className="h-12 border-white/25 bg-transparent px-6 text-base text-background hover:bg-white/10 hover:text-background"
          >
            <Link href="/pricing">Compare plans</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
