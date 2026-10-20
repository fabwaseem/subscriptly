import type { ReactNode } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Card, CardContent } from "@/components/ui/card";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="dotgrid relative flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="relative mb-7 flex flex-col items-center gap-3">
        <BrandMark className="size-11" />
        <span className="text-center">
          <span className="block font-display text-xl font-semibold tracking-[-0.02em]">Subscriptly</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Every subscription, under control.
          </span>
        </span>
      </Link>
      <Card className="relative w-full max-w-md shadow-raised">
        <CardContent className="pt-2">
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </CardContent>
      </Card>
      {footer && <div className="relative mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
    </main>
  );
}
