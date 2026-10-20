"use client";

import { Cell, Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMoney } from "@/lib/money";

export interface CategorySlice {
  name: string;
  color: string;
  monthlyMinor: number;
}

export function CategoryDonut({ data, currency }: { data: CategorySlice[]; currency: string }) {
  const config: ChartConfig = Object.fromEntries(
    data.map((d) => [d.name, { label: d.name, color: d.color }]),
  );
  return (
    <ChartContainer config={config} className="mx-auto aspect-square max-h-[240px]">
      <PieChart>
        <ChartTooltip
          content={
            <ChartTooltipContent
              nameKey="name"
              formatter={(value) => formatMoney(Number(value), currency)}
            />
          }
        />
        <Pie
          data={data}
          dataKey="monthlyMinor"
          nameKey="name"
          innerRadius={62}
          outerRadius={88}
          paddingAngle={2}
          strokeWidth={0}
          isAnimationActive
          animationDuration={800}
          animationEasing="ease-out"
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
      </PieChart>
    </ChartContainer>
  );
}
