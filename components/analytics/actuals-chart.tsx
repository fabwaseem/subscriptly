"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMoney } from "@/lib/money";

const config = {
  totalMinor: { label: "Recorded charges", color: "var(--chart-1)" },
} satisfies ChartConfig;

/**
 * 12-month bar chart of *actual* recorded Charge rows (not projections).
 * `month` arrives as "YYYY-MM"; labels are derived with UTC calendar math so
 * they match the timezone-bucketed keys the server computed.
 */
export function ActualsChart({
  data,
  currency,
}: {
  data: { month: string; label: string; totalMinor: number }[];
  currency: string;
}) {
  return (
    <ChartContainer config={config} className="aspect-auto h-[260px] w-full">
      <BarChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={70}
          tickFormatter={(v: number) => formatMoney(v, currency)}
        />
        <ChartTooltip
          content={<ChartTooltipContent formatter={(value) => formatMoney(Number(value), currency)} />}
        />
        <Bar
          dataKey="totalMinor"
          fill="var(--color-totalMinor)"
          radius={[4, 4, 0, 0]}
          maxBarSize={42}
          isAnimationActive
          animationDuration={800}
          animationEasing="ease-out"
        />
      </BarChart>
    </ChartContainer>
  );
}
