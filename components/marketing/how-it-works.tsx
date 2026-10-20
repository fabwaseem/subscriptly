import { Download, Bell, PiggyBank } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const STEPS = [
  {
    icon: Download,
    step: "01",
    title: "Add what you pay for",
    description:
      "Enter subscriptions manually in under a minute each, or import them all from a CSV. Most people are done in about ten minutes.",
  },
  {
    icon: Bell,
    step: "02",
    title: "Set how you want to be warned",
    description:
      "Choose reminder timing per subscription — 7 days, 3 days, the day before. Subscriptly watches the calendar so you don't have to.",
  },
  {
    icon: PiggyBank,
    step: "03",
    title: "Review and save",
    description:
      "Check the monthly review for price increases, duplicates, and cheaper billing options. Decide — cancel, switch, or keep — on your terms.",
  },
];

export function HowItWorks() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STEPS.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title} className="h-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="size-7" />
                </div>
                <span className="font-display text-5xl font-semibold tracking-[-0.02em] text-foreground/15">
                  {item.step}
                </span>
              </div>
              <CardTitle className="pt-3 font-display text-xl">{item.title}</CardTitle>
              <CardDescription className="leading-relaxed">{item.description}</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        );
      })}
    </div>
  );
}
