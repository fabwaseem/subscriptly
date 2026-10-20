import { Download, Bell, PiggyBank } from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const STEPS = [
  {
    icon: Download,
    step: "Step 1",
    title: "Add what you pay for",
    description:
      "Enter subscriptions manually in under a minute each, or import them all from a CSV. Most people are done in about ten minutes.",
  },
  {
    icon: Bell,
    step: "Step 2",
    title: "Set how you want to be warned",
    description:
      "Choose reminder timing per subscription — 7 days, 3 days, the day before. Subscriptly watches the calendar so you don't have to.",
  },
  {
    icon: PiggyBank,
    step: "Step 3",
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
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  {item.step}
                </span>
              </div>
              <CardTitle className="pt-2">{item.title}</CardTitle>
              <CardDescription className="leading-relaxed">{item.description}</CardDescription>
            </CardHeader>
            <CardContent />
          </Card>
        );
      })}
    </div>
  );
}
