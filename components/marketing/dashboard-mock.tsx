import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, TrendingDown, TrendingUp } from "@/components/icons";

const ROWS = [
  { name: "Figma", category: "Design", amount: "$15.00", cycle: "Monthly", next: "Oct 28", tone: "bg-violet-500" },
  { name: "Spotify", category: "Music", amount: "$11.99", cycle: "Monthly", next: "Nov 02", tone: "bg-emerald-500" },
  { name: "Notion", category: "Productivity", amount: "$10.00", cycle: "Monthly", next: "Nov 05", tone: "bg-neutral-800 dark:bg-neutral-200" },
  { name: "iCloud+", category: "Storage", amount: "$2.99", cycle: "Monthly", next: "Nov 09", tone: "bg-sky-500" },
  { name: "Domain — annual", category: "Hosting", amount: "$14.99", cycle: "Yearly", next: "Dec 14", tone: "bg-amber-500" },
];

export function DashboardMock() {
  return (
    <div className="marketing-mock w-full" aria-hidden="true">
      <Card className="overflow-hidden shadow-xl shadow-primary/5 ring-1 ring-foreground/10">
        <CardHeader className="border-b bg-muted/40 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">October overview</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground">5 active subscriptions · 1 trial ending</p>
            </div>
            <Badge variant="secondary" className="gap-1">
              <Bell className="size-3" /> 2 reminders on
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 pt-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border bg-background p-3">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Monthly spend</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">$187.42</p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                <TrendingDown className="size-3" /> 8.2% vs Sept
              </p>
            </div>
            <div className="rounded-lg border bg-background p-3">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Yearly forecast</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">$2,248</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Across 14 services</p>
            </div>
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
              <p className="text-[11px] font-medium tracking-wide text-primary uppercase">Potential saving</p>
              <p className="mt-1 text-xl font-semibold tracking-tight text-primary">$312/yr</p>
              <p className="mt-1 text-[11px] text-muted-foreground">2 suggestions found</p>
            </div>
          </div>

          {/* Mini bar chart — pure CSS */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium">Spend by category</span>
              <span className="text-muted-foreground">Last 6 months</span>
            </div>
            <div className="flex h-20 items-end gap-2">
              {[42, 58, 51, 66, 61, 78].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className={`w-full rounded-t-md ${i === 5 ? "bg-primary" : "bg-primary/25"}`}
                    style={{ height: `${h}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {["May", "Jun", "Jul", "Aug", "Sep", "Oct"][i]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y rounded-lg border">
            {ROWS.map((row) => (
              <div key={row.name} className="flex items-center gap-3 px-3 py-2.5">
                <span className={`size-2.5 shrink-0 rounded-full ${row.tone}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.category} · {row.cycle}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium tabular-nums">{row.amount}</p>
                  <p className="text-xs text-muted-foreground">Renews {row.next}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 p-3 text-amber-900 ring-1 ring-amber-200/70 dark:bg-amber-950/30 dark:text-amber-200 dark:ring-amber-900/50">
            <TrendingUp className="mt-0.5 size-4 shrink-0" />
            <p className="text-xs leading-relaxed">
              <span className="font-semibold">Price increase detected:</span> Spotify Premium rises
              from $11.99 to $12.99 on Nov 2 — that is $12 more per year. Review before it renews.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
