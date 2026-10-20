import type { ReactNode } from "react";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AppIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * The house signature pieces, lifted from the polished subscription modal:
 * brand-tinted icon tiles, small-caps section labels with a trailing
 * hairline, card headings, and the branded dialog shell (header band over
 * a hairline, scrolling body, sticky footer). Every page composes these
 * so the app reads as one designed product, not stock components.
 */

const TILE_TONES = {
  primary: "bg-primary/10 text-primary",
  muted: "bg-muted text-muted-foreground",
  warning: "bg-warning-soft text-warning",
  destructive: "bg-destructive/10 text-destructive",
} as const;

const TILE_SIZES = {
  sm: "size-9 rounded-lg [&_svg]:size-4",
  md: "size-10 rounded-xl [&_svg]:size-5",
  lg: "size-11 rounded-xl [&_svg]:size-5",
} as const;

export function IconTile({
  icon: Icon,
  size = "md",
  tone = "primary",
  className,
}: {
  icon: AppIcon;
  size?: keyof typeof TILE_SIZES;
  tone?: keyof typeof TILE_TONES;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center",
        TILE_SIZES[size],
        TILE_TONES[tone],
        className,
      )}
    >
      <Icon />
    </span>
  );
}

/** Small-caps section label with a trailing hairline (sidebar/modal motif). */
export function SectionLabel({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <h3 className="text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-muted-foreground uppercase">
        {children}
      </h3>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      {action}
    </div>
  );
}

/** Card header content: icon tile + title + one-line description (+ action). */
export function CardHeading({
  icon,
  title,
  description,
  action,
  tone = "primary",
  className,
}: {
  icon: AppIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  tone?: keyof typeof TILE_TONES;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start gap-3.5", className)}>
      <IconTile icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <p className="font-heading text-base leading-snug font-semibold tracking-[-0.01em]">
          {title}
        </p>
        {description ? (
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/** The branded dialog header band: icon tile + display title + one-liner. */
export function DialogBrandHeader({
  icon,
  title,
  description,
}: {
  icon: AppIcon;
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 border-b border-border px-6 py-5 pr-14">
      <IconTile icon={icon} size="lg" />
      <DialogHeader className="min-w-0 gap-1 pt-0.5">
        <DialogTitle className="font-display text-[22px] leading-tight">{title}</DialogTitle>
        {description ? <DialogDescription>{description}</DialogDescription> : null}
      </DialogHeader>
    </div>
  );
}

/**
 * Dialog shell matching the subscription modal: branded header band, a
 * scrolling body, and an optional sticky footer — all inside one
 * <DialogContent> with p-0 so the bands run full-bleed.
 */
export function BrandDialogContent({
  icon,
  title,
  description,
  children,
  footer,
  className,
  bodyClassName,
}: {
  icon: AppIcon;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <DialogContent
      className={cn(
        "flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg",
        className,
      )}
    >
      <DialogBrandHeader icon={icon} title={title} description={description} />
      <div className={cn("min-w-0 overflow-y-auto px-6 py-5", bodyClassName)}>{children}</div>
      {footer ? (
        <div className="flex flex-col-reverse gap-2 border-t border-border bg-muted/50 px-6 py-4 sm:flex-row sm:justify-end">
          {footer}
        </div>
      ) : null}
    </DialogContent>
  );
}
