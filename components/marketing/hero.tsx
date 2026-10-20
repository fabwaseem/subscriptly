import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardMock } from "./dashboard-mock";
import { COMPANIES_STRIP } from "./data";

export function Hero({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const primaryHref = isAuthenticated ? "/app" : "/signup";
  const primaryLabel = isAuthenticated ? "Open dashboard" : "Get started free";

  return (
    <section className="relative overflow-hidden border-b">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary/20" aria-hidden="true" />
      <div className="mx-auto w-full max-w-6xl px-4 pt-16 pb-14 sm:px-6 lg:px-8 lg:pt-24 lg:pb-20">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div className="marketing-fade-up">
            <Badge variant="secondary" className="mb-5">
              Subscription tracking, without bank access
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
              Every subscription, under control.
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
              Subscriptly keeps every recurring charge in one calm place — renewal reminders
              before you are billed, clear spending analytics, and honest savings suggestions.
              No bank login. No surprises.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" asChild className="h-11 px-5 text-base">
                <Link href={primaryHref}>
                  {primaryLabel} <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-11 px-5 text-base">
                <Link href="/pricing">See pricing</Link>
              </Button>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" /> Free for up to 10 subscriptions
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" /> No card required
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-primary" /> Export anytime
              </li>
            </ul>
          </div>
          <div className="marketing-fade-up marketing-delay-1">
            <DashboardMock />
          </div>
        </div>

        <div className="mt-16 border-t pt-8">
          <p className="text-center text-xs font-medium tracking-widest text-muted-foreground uppercase">
            Trusted by individuals and small teams who track spend carefully
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3">
            {COMPANIES_STRIP.map((name) => (
              <span key={name} className="text-sm font-semibold tracking-tight text-muted-foreground/80">
                {name}
              </span>
            ))}
          </div>
          <p className="mt-3 text-center text-[11px] text-muted-foreground/70">
            Illustrative customer names — representative of the teams Subscriptly is built for.
          </p>
        </div>
      </div>
    </section>
  );
}
