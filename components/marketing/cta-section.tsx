import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function CtaSection({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  return (
    <Card className="overflow-hidden bg-primary text-primary-foreground">
      <CardContent className="px-6 py-10 text-center sm:px-10 sm:py-12">
        <h2 className="mx-auto max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          Stop paying for subscriptions you forgot you had.
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
          Add your first subscriptions in minutes. Free for up to 10 — no card, no bank login,
          no commitment.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button
            size="lg"
            variant="secondary"
            asChild
            className="h-11 bg-background px-5 text-base text-foreground hover:bg-background/90"
          >
            <Link href={isAuthenticated ? "/app" : "/signup"}>
              {isAuthenticated ? "Open dashboard" : "Create free account"} <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button
            size="lg"
            variant="outline"
            asChild
            className="h-11 border-primary-foreground/30 bg-transparent px-5 text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          >
            <Link href="/pricing">Compare plans</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
