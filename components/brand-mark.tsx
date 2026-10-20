import Link from "next/link";
import { cn } from "@/lib/utils";

/** Editorial brand tile: ink square, bold S, green full stop. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-background",
        className,
      )}
    >
      <span className="font-display text-[19px] leading-none font-bold tracking-[-0.02em]">
        S<span className="text-primary">.</span>
      </span>
    </span>
  );
}

/** Brand mark + wordmark lockup, links home. */
export function BrandLockup({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="Subscriptly home">
      <BrandMark className="size-8" />
      <span className="font-display text-[19px] font-semibold tracking-[-0.02em]">
        Subscriptly
      </span>
    </Link>
  );
}
