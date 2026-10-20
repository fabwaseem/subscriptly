import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FEATURES } from "./data";

export function FeatureGrid({ limit }: { limit?: number }) {
  const items = typeof limit === "number" ? FEATURES.slice(0, limit) : FEATURES;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((feature) => {
        const Icon = feature.icon;
        return (
          <Card
            key={feature.title}
            className="h-full transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-raised"
          >
            <CardHeader>
              <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-7" />
              </div>
              <CardTitle className="font-display text-xl">{feature.title}</CardTitle>
              <CardDescription className="leading-relaxed">{feature.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="border-t border-border pt-3 text-xs font-medium text-muted-foreground">
                {feature.detail}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  const alignClass = align === "center" ? "mx-auto text-center items-center" : "text-left items-start";
  return (
    <div className={`flex max-w-2xl flex-col ${alignClass}`}>
      <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
        <span className="size-1.5 rounded-[2px] bg-primary" aria-hidden="true" />
        {eyebrow}
      </p>
      <h2 className="mt-4 font-display text-4xl font-semibold tracking-[-0.02em] text-balance sm:text-5xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}
