import { providerColor } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Colored initial chip used in place of provider logos (no fake brand assets). */
export function ProviderChip({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const color = providerColor(name);
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  const sizes = {
    sm: "size-7 text-xs rounded-md",
    md: "size-9 text-sm rounded-lg",
    lg: "size-12 text-lg rounded-xl",
  } as const;
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center font-bold text-white", sizes[size], className)}
      style={{ backgroundColor: color }}
    >
      {initial}
    </span>
  );
}
