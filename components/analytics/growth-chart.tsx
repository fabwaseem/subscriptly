"use client";

import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const config = {
  created: { label: "New subscriptions", color: "var(--chart-2)" },
  cumulative: { label: "Total tracked", color: "var(--chart-4)" },
} satisfies ChartConfig;

/**
 * Subscription growth: bars = subscriptions created that month, line =
 * running total of all subscriptions ever created (including archived).
 */
export function GrowthChart({
  data,
}: {
  data: { month: string; label: string; created: number; cumulative: number }[];
}) {
  return (
    <ChartContainer config={config} className="aspect-auto h-[260px] w-full">
      <ComposedChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" />
        <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar
          dataKey="created"
          fill="var(--color-created)"
          radius={[4, 4, 0, 0]}
          maxBarSize={42}
          isAnimationActive
          animationDuration={800}
          animationEasing="ease-out"
        />
        <Line
          type="monotone"
          dataKey="cumulative"
          stroke="var(--color-cumulative)"
          strokeWidth={2}
          dot={false}
          isAnimationActive
          animationDuration={800}
          animationEasing="ease-out"
        />
      </ComposedChart>
    </ChartContainer>
  );
}
